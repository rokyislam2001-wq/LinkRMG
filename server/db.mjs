import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import './env.mjs';
import {
  OWNER_EMAIL,
  SECONDARY_ADMIN_EMAIL,
  ALL_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
  STAFF_ROLES,
  isStaffRole,
  normalizePermissionsForRole,
  getEffectivePermissions,
} from './rbac.mjs';
import {
  hashPassword,
  verifyPassword,
  hashSha256,
  signToken,
  verifyToken,
  verifyTotpCode,
  verifyAndConsumeBackupCode,
} from './security.mjs';
import {
  ALLOWED_FACTORY_STATUSES,
  slugifyFactoryName,
  computeFactoryCompletion,
  migrateFactoryTables,
  backfillFactoryTables,
  checkDuplicateFactory,
  insertNormalizedFactoryChildren,
  getNormalizedFactories,
} from './factoryHelpers.mjs';

export { checkDuplicateFactory };

export const PRIMARY_ADMIN_ACCOUNTS = [
  {
    id: 'user-admin-roky',
    email: OWNER_EMAIL,
    fullName: 'Roky Islam',
    role: 'super_admin',
    isOwner: true,
    permissions: ALL_PERMISSIONS,
    companyName: 'LinkRMG Platform Administration',
    passwordEnvKeys: ['ADMIN_ROKY_PASSWORD', 'LINKRMG_ADMIN_PASSWORD'],
  },
  {
    id: 'user-admin-tiash',
    email: SECONDARY_ADMIN_EMAIL,
    fullName: 'M. Tiash',
    role: 'admin',
    isOwner: false,
    permissions: DEFAULT_ADMIN_PERMISSIONS,
    companyName: 'LinkRMG Platform Administration',
    passwordEnvKeys: ['ADMIN_MTIASH_PASSWORD', 'LINKRMG_ADMIN_PASSWORD'],
  },
];

function getConfiguredAdmins() {
  const map = new Map();
  for (const admin of PRIMARY_ADMIN_ACCOUNTS) {
    map.set(admin.email.toLowerCase(), admin);
  }
  const extraRaw = process.env.ADMIN_EMAILS || '';
  for (const raw of extraRaw.split(',')) {
    const email = raw.trim().toLowerCase();
    if (!email || map.has(email)) continue;
    const slug = email.split('@')[0].replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '') || 'admin';
    map.set(email, {
      id: `user-admin-${slug}`,
      email,
      fullName: email.split('@')[0],
      role: 'admin',
      isOwner: false,
      permissions: DEFAULT_ADMIN_PERMISSIONS,
      companyName: 'LinkRMG Platform Administration',
      passwordEnvKeys: ['LINKRMG_ADMIN_PASSWORD'],
    });
  }
  return Array.from(map.values());
}

export function isConfiguredAdminEmail(email) {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return false;
  return getConfiguredAdmins().some((a) => a.email.toLowerCase() === normalized);
}

export function ensureAdminAccounts(db, { syncPasswordsFromEnv = false } = {}) {
  const now = new Date().toISOString();
  const admins = getConfiguredAdmins();
  const forceSync = syncPasswordsFromEnv || process.env.LINKRMG_FORCE_ENV_PASSWORDS === 'true';

  runInTransaction(db, () => {
    // Remove legacy demo admin account if present
    db.prepare("DELETE FROM profiles WHERE id = 'user-admin-1' OR lower(email) = 'admin@linkrmg.com'").run();

    // Clean up legacy demo admin references in audit & verification logs
    db.prepare(
      "UPDATE audit_logs SET actor_id = 'user-admin-roky', actor_name = 'Roky Islam (Super Admin)' WHERE actor_id = 'user-admin-1' OR actor_name LIKE 'Kamal Hossain%'"
    ).run();
    db.prepare(
      "UPDATE factory_verification_logs SET actor_id = 'user-admin-roky', actor_name = 'Roky Islam (Super Admin)' WHERE actor_id = 'user-admin-1' OR actor_name LIKE 'Kamal Hossain%'"
    ).run();

    // Ensure no unauthorized user has is_owner=1 or super_admin except OWNER_EMAIL
    db.prepare(
      "UPDATE profiles SET is_owner = 0, role = CASE WHEN role = 'super_admin' THEN 'admin' ELSE role END WHERE lower(email) != lower(?)"
    ).run(OWNER_EMAIL);

    for (const admin of admins) {
      let envPassword = '';
      for (const envKey of admin.passwordEnvKeys) {
        const candidate = (process.env[envKey] || '').trim();
        if (candidate.length >= 6) {
          envPassword = candidate;
          break;
        }
      }

      const existing = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(admin.email);
      const isOwner = admin.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
      if (existing) {
        const targetRole = isOwner ? 'super_admin' : (STAFF_ROLES.has(existing.role) ? existing.role : admin.role);
        const existingPerms = parseJson(existing.permissions, []);
        const resolvedPerms = isOwner
          ? ALL_PERMISSIONS
          : existingPerms.length > 0
            ? normalizePermissionsForRole(targetRole, existingPerms)
            : admin.permissions;

        const applyEnvPw = Boolean(envPassword && (!existing.password_hash || forceSync));
        db.prepare(`
          UPDATE profiles
          SET role = ?, is_owner = ?, account_status = 'active', permissions = ?${applyEnvPw ? ', password_hash = ?' : ''}, updated_at = ?
          WHERE id = ?
        `).run(
          ...(applyEnvPw
            ? [targetRole, isOwner ? 1 : 0, JSON.stringify(resolvedPerms), hashPassword(envPassword), now, existing.id]
            : [targetRole, isOwner ? 1 : 0, JSON.stringify(resolvedPerms), now, existing.id])
        );
      } else {
        db.prepare(`
          INSERT INTO profiles (
            id, email, full_name, role, is_owner, permissions, company_name, phone,
            password_hash, account_status, avatar_url, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 'active', NULL, ?, ?)
        `).run(
          admin.id,
          admin.email,
          admin.fullName,
          admin.role,
          isOwner ? 1 : 0,
          JSON.stringify(admin.permissions),
          admin.companyName,
          envPassword ? hashPassword(envPassword) : null,
          now,
          now
        );
      }
    }
  });
}

export function setAdminPassword(db, email, password) {
  const normalized = (email || '').trim().toLowerCase();
  if (!isConfiguredAdminEmail(normalized)) {
    return { error: `Email "${email}" is not in the configured admin list.`, status: 400 };
  }
  if (!password || password.length < 6) {
    return { error: 'Admin password must be at least 6 characters long.', status: 400 };
  }
  ensureAdminAccounts(db);
  const row = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(normalized);
  if (!row) {
    return { error: 'Admin profile could not be provisioned.', status: 500 };
  }
  const isOwner = normalized === OWNER_EMAIL.toLowerCase();
  const nextRole = isOwner ? 'super_admin' : (STAFF_ROLES.has(row.role) ? row.role : 'admin');
  db.prepare(
    "UPDATE profiles SET role = ?, is_owner = ?, account_status = 'active', password_hash = ?, updated_at = ? WHERE id = ?"
  ).run(nextRole, isOwner ? 1 : 0, hashPassword(password), new Date().toISOString(), row.id);
  return {
    status: 200,
    profile: mapProfile(db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id), { includeStaffFields: true }),
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const defaultDbPath = path.join(rootDir, 'database', 'linkrmg.db');
const schemaPath = path.join(rootDir, 'database', 'schema.sql');
const seedPath = path.join(rootDir, 'src', 'lib', 'seedData.json');

let dbInstance = null;

export function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function getDb(dbPath = process.env.LINKRMG_DB_PATH || defaultDbPath) {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);

  // Migrate pre-existing tables before executing schemaSql (so new indexes on migrated columns succeed)
  migrateFactoryTables(db);

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // Ensure newer profile columns exist on pre-existing databases
  const profileCols = db.prepare('PRAGMA table_info(profiles)').all().map((c) => c.name);
  const extraProfileCols = [
    ['password_hash', 'TEXT'],
    ['is_owner', 'INTEGER NOT NULL DEFAULT 0'],
    ['permissions', "TEXT NOT NULL DEFAULT '[]'"],
    ['country', 'TEXT'],
    ['buyer_verification_status', "TEXT NOT NULL DEFAULT 'pending'"],
    ['buyer_documents', "TEXT NOT NULL DEFAULT '[]'"],
    ['internal_notes', 'TEXT'],
    ['recommended_action', 'TEXT'],
    ['recommendation_note', 'TEXT'],
    ['recommended_by', 'TEXT'],
    ['recommended_at', 'TEXT'],
    ['last_login_at', 'TEXT'],
    ['mfa_enabled', 'INTEGER NOT NULL DEFAULT 0'],
    ['mfa_secret', 'TEXT'],
    ['mfa_backup_codes', 'TEXT'],
    ['updated_at', 'TEXT'],
  ];
  for (const [col, def] of extraProfileCols) {
    if (!profileCols.includes(col)) {
      db.exec(`ALTER TABLE profiles ADD COLUMN ${col} ${def}`);
    }
  }

  backfillFactoryTables(db);

  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM factories').get().count;
  if (existingCount === 0) {
    seedDatabase(db);
  } else {
    ensureAdminAccounts(db);
  }

  dbInstance = db;
  return db;
}

export function getActorById(db, actorId) {
  if (!actorId) return null;
  const row = db
    .prepare('SELECT id, email, full_name, role, is_owner, permissions, account_status, mfa_enabled FROM profiles WHERE id = ?')
    .get(actorId);
  if (!row || row.account_status === 'suspended') return null;
  const permissions = parseJson(row.permissions, []);
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    isOwner: Boolean(row.is_owner),
    permissions: getEffectivePermissions({ role: row.role, isOwner: Boolean(row.is_owner), permissions }),
    mfaEnabled: Boolean(row.mfa_enabled),
  };
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function writeAuditLog(db, entry) {
  const now = entry.createdAt || new Date().toISOString();
  const id = entry.id || `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const record = {
    id,
    actorId: entry.actorId || 'system',
    actorEmail: entry.actorEmail ?? null,
    actorName: entry.actorName || 'System',
    actorRole: entry.actorRole ?? null,
    action: entry.action,
    entityType: entry.entityType || 'user',
    entityId: entry.entityId || 'system',
    previousValue: entry.previousValue ?? null,
    updatedValue: entry.updatedValue ?? null,
    actionResult: entry.actionResult || 'success',
    details: entry.details ?? null,
    ipAddress: entry.ipAddress ?? null,
    createdAt: now,
  };
  db.prepare(`
    INSERT INTO audit_logs (
      id, actor_id, actor_email, actor_name, actor_role, action,
      entity_type, entity_id, previous_value, updated_value,
      action_result, details, ip_address, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.actorId,
    record.actorEmail,
    record.actorName,
    record.actorRole,
    record.action,
    record.entityType,
    record.entityId,
    record.previousValue,
    record.updatedValue,
    record.actionResult,
    record.details,
    record.ipAddress,
    record.createdAt
  );
  return record;
}

function insertFactoryChildren(db, factoryId, capabilities = [], machinery = [], certifications = []) {
  const insertCap = db.prepare(`
    INSERT INTO factory_capabilities (id, factory_id, product_category, monthly_capacity, capacity_unit, minimum_order_quantity, lead_time_days)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of capabilities) {
    insertCap.run(
      c.id,
      factoryId,
      c.productCategory,
      c.monthlyCapacity,
      c.capacityUnit || 'pcs',
      c.minimumOrderQuantity,
      c.leadTimeDays
    );
  }

  const insertMac = db.prepare(`
    INSERT INTO factory_machinery (id, factory_id, machine_type, brand_model, quantity, operational_status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const m of machinery) {
    insertMac.run(
      m.id,
      factoryId,
      m.machineType,
      m.brandModel ?? null,
      m.quantity,
      m.operationalStatus || 'Operational',
      m.notes ?? null
    );
  }

  const insertCert = db.prepare(`
    INSERT INTO certifications (id, factory_id, certification_type, issuer, issue_date, expiry_date, verification_status, document_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const cert of certifications) {
    insertCert.run(
      cert.id,
      factoryId,
      cert.certificationType,
      cert.issuer,
      cert.issueDate,
      cert.expiryDate,
      cert.verificationStatus || 'pending',
      cert.documentPath ?? null
    );
  }
}

export function seedDatabase(db) {
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  // Preserve existing admin/staff password hashes & MFA config across seed resets
  const existingStaffCreds = new Map();
  try {
    const adminRows = db
      .prepare(
        "SELECT email, password_hash, mfa_enabled, mfa_secret, mfa_backup_codes FROM profiles WHERE role IN ('super_admin', 'admin', 'moderator')"
      )
      .all();
    for (const r of adminRows) {
      existingStaffCreds.set(r.email.toLowerCase(), {
        passwordHash: r.password_hash,
        mfaEnabled: r.mfa_enabled,
        mfaSecret: r.mfa_secret,
        mfaBackupCodes: r.mfa_backup_codes,
      });
    }
  } catch {
    // profiles table may be empty on first run
  }

  runInTransaction(db, () => {
    const clearOrder = [
      'saved_factories',
      'job_applications',
      'quotations',
      'inquiries',
      'notifications',
      'audit_logs',
      'factory_verification_logs',
      'factory_documents',
      'factory_gallery',
      'factory_infrastructure',
      'factory_products',
      'factory_capabilities',
      'factory_machinery',
      'factory_certifications',
      'certifications',
      'entity_documents',
      'uploaded_files',
      'supplier_products',
      'buyer_requests',
      'jobs',
      'factories',
      'suppliers',
      'profiles',
      'industry_insights',
    ];
    for (const table of clearOrder) {
      db.exec(`DELETE FROM ${table}`);
    }

    const insertProfile = db.prepare(`
      INSERT INTO profiles (
        id, email, full_name, role, is_owner, permissions, company_name, phone, country,
        account_status, buyer_verification_status, avatar_url, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of seed.profiles) {
      const role = p.role || 'buyer';
      const perms = normalizePermissionsForRole(role, p.permissions);
      insertProfile.run(
        p.id,
        p.email,
        p.fullName,
        role,
        p.isOwner ? 1 : 0,
        JSON.stringify(perms),
        p.companyName ?? null,
        p.phone ?? null,
        p.country ?? (role === 'buyer' ? 'International' : 'Bangladesh'),
        p.accountStatus || 'active',
        p.buyerVerificationStatus || (role === 'buyer' ? 'verified' : 'pending'),
        p.avatarUrl ?? null,
        p.createdAt,
        p.createdAt
      );
    }

    const insertFactory = db.prepare(`
      INSERT INTO factories (
        id, owner_id, name, slug, tagline, description, address, district, industrial_area,
        manufacturing_types, year_established, total_workers, compliance_score, website,
        contact_email, contact_phone, verification_status, cover_image, logo_url, images,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of seed.factories) {
      insertFactory.run(
        f.id,
        f.ownerId,
        f.name,
        f.slug,
        f.tagline || '',
        f.description || '',
        f.address || '',
        f.district || '',
        f.industrialArea ?? null,
        JSON.stringify(f.manufacturingTypes || []),
        f.yearEstablished,
        f.totalWorkers,
        f.complianceScore,
        f.website ?? null,
        f.contactEmail || '',
        f.contactPhone || '',
        f.verificationStatus || 'pending',
        f.coverImage || '',
        f.logoUrl ?? null,
        JSON.stringify(f.images || []),
        f.createdAt,
        f.updatedAt
      );
      insertNormalizedFactoryChildren(db, f.id, f, { isAdmin: true });
    }

    const insertSupplier = db.prepare(`
      INSERT INTO suppliers (
        id, owner_id, company_name, category, description, address, district,
        verification_status, contact_email, contact_phone, logo_url, cover_image, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertProduct = db.prepare(`
      INSERT INTO supplier_products (
        id, supplier_id, product_name, category, description, minimum_order_quantity, unit, lead_time, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of seed.suppliers) {
      insertSupplier.run(
        s.id,
        s.ownerId,
        s.companyName,
        s.category,
        s.description || '',
        s.address || '',
        s.district || '',
        s.verificationStatus || 'pending',
        s.contactEmail || '',
        s.contactPhone || '',
        s.logoUrl ?? null,
        s.coverImage ?? null,
        s.createdAt
      );
      for (const prod of s.products || []) {
        insertProduct.run(
          prod.id,
          s.id,
          prod.productName,
          prod.category,
          prod.description || '',
          prod.minimumOrderQuantity ?? 1,
          prod.unit || 'pcs',
          prod.leadTime || '',
          prod.imageUrl ?? null
        );
      }
    }

    const insertRfq = db.prepare(`
      INSERT INTO buyer_requests (
        id, buyer_id, buyer_name, buyer_company, product_type, description, quantity, unit,
        target_price, currency, delivery_date, destination_market, required_capabilities,
        status, attachment_url, quotation_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of seed.buyerRequests) {
      insertRfq.run(
        r.id,
        r.buyerId,
        r.buyerName,
        r.buyerCompany,
        r.productType,
        r.description,
        r.quantity,
        r.unit || 'pcs',
        r.targetPrice ?? null,
        r.currency || 'USD',
        r.deliveryDate,
        r.destinationMarket,
        JSON.stringify(r.requiredCapabilities || []),
        r.status || 'open',
        r.attachmentUrl ?? null,
        r.quotationCount ?? 0,
        r.createdAt
      );
    }

    const insertQuote = db.prepare(`
      INSERT INTO quotations (
        id, buyer_request_id, factory_id, factory_name, submitted_by, quoted_price,
        currency, lead_time_days, validity_date, terms, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const q of seed.quotations) {
      insertQuote.run(
        q.id,
        q.buyerRequestId,
        q.factoryId,
        q.factoryName,
        q.submittedBy,
        q.quotedPrice,
        q.currency || 'USD',
        q.leadTimeDays,
        q.validityDate,
        q.terms,
        q.status || 'submitted',
        q.createdAt
      );
    }

    const insertInquiry = db.prepare(`
      INSERT INTO inquiries (
        id, sender_id, sender_name, sender_email, sender_company, recipient_id,
        factory_id, factory_name, supplier_id, supplier_name, buyer_request_id,
        subject, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const i of seed.inquiries) {
      insertInquiry.run(
        i.id,
        i.senderId,
        i.senderName,
        i.senderEmail,
        i.senderCompany ?? null,
        i.recipientId,
        i.factoryId ?? null,
        i.factoryName ?? null,
        i.supplierId ?? null,
        i.supplierName ?? null,
        i.buyerRequestId ?? null,
        i.subject,
        i.message,
        i.status || 'pending',
        i.createdAt
      );
    }

    const insertSaved = db.prepare(`
      INSERT INTO saved_factories (buyer_id, factory_id, created_at)
      VALUES (?, ?, ?)
    `);
    for (const sf of seed.savedFactories || []) {
      insertSaved.run(sf.buyerId, sf.factoryId, sf.createdAt);
    }

    const insertJob = db.prepare(`
      INSERT INTO jobs (
        id, employer_id, company_name, company_logo, title, department, location,
        employment_type, experience_required, salary_min, salary_max, currency,
        deadline, description, requirements, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const j of seed.jobs) {
      insertJob.run(
        j.id,
        j.employerId,
        j.companyName,
        j.companyLogo ?? null,
        j.title,
        j.department,
        j.location,
        j.employmentType || 'Full-time',
        j.experienceRequired,
        j.salaryMin ?? null,
        j.salaryMax ?? null,
        j.currency || 'BDT',
        j.deadline,
        j.description,
        JSON.stringify(j.requirements || []),
        j.status || 'active',
        j.createdAt
      );
    }

    const insertApp = db.prepare(`
      INSERT INTO job_applications (
        id, job_id, job_title, company_name, applicant_id, applicant_name,
        applicant_email, applicant_phone, resume_url, resume_file_name,
        cover_letter, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of seed.applications) {
      insertApp.run(
        a.id,
        a.jobId,
        a.jobTitle,
        a.companyName,
        a.applicantId,
        a.applicantName,
        a.applicantEmail,
        a.applicantPhone,
        a.resumeUrl ?? null,
        a.resumeFileName ?? null,
        a.coverLetter,
        a.status || 'submitted',
        a.createdAt
      );
    }

    const insertNotif = db.prepare(`
      INSERT INTO notifications (
        id, user_id, title, message, notification_type, read_at, link_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const n of seed.notifications) {
      insertNotif.run(
        n.id,
        n.userId,
        n.title,
        n.message,
        n.notificationType,
        n.readAt ?? null,
        n.linkUrl ?? null,
        n.createdAt
      );
    }

    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (
        id, actor_id, actor_name, action, entity_type, entity_id, details, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const log of seed.auditLogs || []) {
      insertAudit.run(
        log.id,
        log.actorId,
        log.actorName,
        log.action,
        log.entityType,
        log.entityId,
        log.details ?? null,
        log.createdAt
      );
    }

    const insertInsight = db.prepare(`
      INSERT INTO industry_insights (
        id, title, category, summary, content, author, source, published_at, read_time, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const ins of seed.insights || []) {
      insertInsight.run(
        ins.id,
        ins.title,
        ins.category,
        ins.summary,
        ins.content,
        ins.author,
        ins.source,
        ins.publishedAt,
        ins.readTime,
        ins.imageUrl
      );
    }
  });

  // Restore preserved staff credentials & MFA configuration before env/owner sync
  for (const [email, cred] of existingStaffCreds.entries()) {
    if (cred.passwordHash) {
      db.prepare("UPDATE profiles SET password_hash = ? WHERE lower(email) = lower(?) AND password_hash IS NULL").run(
        cred.passwordHash,
        email
      );
    }
    if (cred.mfaEnabled && cred.mfaSecret) {
      db.prepare(
        "UPDATE profiles SET mfa_enabled = ?, mfa_secret = ?, mfa_backup_codes = ? WHERE lower(email) = lower(?)"
      ).run(cred.mfaEnabled, cred.mfaSecret, cred.mfaBackupCodes ?? null, email);
    }
  }
  ensureAdminAccounts(db);
}

export function mapProfile(row, { includeStaffFields = false } = {}) {
  const role = row.role;
  const isOwner = Boolean(row.is_owner);
  const rawPerms = parseJson(row.permissions, []);
  const permissions = includeStaffFields
    ? getEffectivePermissions({ role, isOwner, permissions: rawPerms })
    : undefined;

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role,
    ...(includeStaffFields ? { isOwner, permissions } : {}),
    companyName: row.company_name ?? undefined,
    phone: row.phone ?? undefined,
    country: row.country ?? undefined,
    accountStatus: row.account_status,
    buyerVerificationStatus: row.buyer_verification_status ?? undefined,
    ...(includeStaffFields
      ? {
          internalNotes: row.internal_notes ?? undefined,
          recommendedAction: row.recommended_action ?? undefined,
          recommendationNote: row.recommendation_note ?? undefined,
          recommendedBy: row.recommended_by ?? undefined,
          recommendedAt: row.recommended_at ?? undefined,
          lastLoginAt: row.last_login_at ?? undefined,
          mfaEnabled: Boolean(row.mfa_enabled),
        }
      : {}),
    avatarUrl: row.avatar_url ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

function mapFactory(row, capabilities, machinery, certifications) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    description: row.description,
    address: row.address,
    district: row.district,
    industrialArea: row.industrial_area ?? undefined,
    manufacturingTypes: parseJson(row.manufacturing_types, []),
    yearEstablished: row.year_established,
    totalWorkers: row.total_workers,
    complianceScore: row.compliance_score,
    website: row.website ?? undefined,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    verificationStatus: row.verification_status,
    coverImage: row.cover_image,
    logoUrl: row.logo_url ?? undefined,
    images: parseJson(row.images, []),
    capabilities,
    machinery,
    certifications,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getFactories(db, actor = null) {
  return getNormalizedFactories(db, actor);
}

export function getSuppliers(db, actor = null) {
  const isStaff = isStaffRole(actor?.role);
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY created_at DESC').all();
  const products = db.prepare('SELECT * FROM supplier_products').all();
  const docs = db.prepare("SELECT * FROM entity_documents WHERE entity_type = 'supplier'").all();
  const productsBySupplier = new Map();
  for (const p of products) {
    if (!productsBySupplier.has(p.supplier_id)) productsBySupplier.set(p.supplier_id, []);
    productsBySupplier.get(p.supplier_id).push({
      id: p.id,
      supplierId: p.supplier_id,
      productName: p.product_name,
      category: p.category,
      description: p.description,
      minimumOrderQuantity: p.minimum_order_quantity,
      unit: p.unit,
      leadTime: p.lead_time,
      imageUrl: p.image_url ?? undefined,
    });
  }
  const docsBySupplier = new Map();
  for (const d of docs) {
    if (!docsBySupplier.has(d.entity_id)) docsBySupplier.set(d.entity_id, []);
    docsBySupplier.get(d.entity_id).push({
      id: d.id,
      entityType: d.entity_type,
      entityId: d.entity_id,
      documentType: d.document_type,
      title: d.title,
      fileId: d.file_id ?? undefined,
      fileName: d.file_name,
      fileUrl: d.file_url ?? undefined,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      expiryDate: d.expiry_date ?? undefined,
      verificationStatus: d.verification_status,
      adminRemarks: d.admin_remarks ?? undefined,
      internalNotes: isStaff ? (d.internal_notes ?? undefined) : undefined,
      reviewedBy: d.reviewed_by ?? undefined,
      reviewedAt: d.reviewed_at ?? undefined,
      createdAt: d.created_at,
    });
  }

  return rows
    .filter((s) => isStaff || (actor?.id && s.owner_id === actor.id) || s.verification_status !== 'suspended')
    .map((s) => ({
      id: s.id,
      ownerId: s.owner_id,
      companyName: s.company_name,
      category: s.category,
      description: s.description,
      address: s.address,
      district: s.district,
      verificationStatus: s.verification_status,
      adminRemarks: isStaff || (actor?.id && s.owner_id === actor.id) ? (s.admin_remarks ?? undefined) : undefined,
      internalNotes: isStaff ? (s.internal_notes ?? undefined) : undefined,
      recommendedAction: isStaff ? (s.recommended_action ?? undefined) : undefined,
      recommendationNote: isStaff ? (s.recommendation_note ?? undefined) : undefined,
      recommendedBy: isStaff ? (s.recommended_by ?? undefined) : undefined,
      recommendedAt: isStaff ? (s.recommended_at ?? undefined) : undefined,
      contactEmail: s.contact_email,
      contactPhone: s.contact_phone,
      logoUrl: s.logo_url ?? undefined,
      coverImage: s.cover_image ?? undefined,
      products: productsBySupplier.get(s.id) || [],
      documents: isStaff || (actor?.id && s.owner_id === actor.id) ? (docsBySupplier.get(s.id) || []) : [],
      createdAt: s.created_at,
      updatedAt: s.updated_at ?? undefined,
    }));
}

export function getBootstrapData(db, buyerId, actor = null) {
  const effectiveActor = actor || (buyerId ? getActorById(db, buyerId) : null);
  const isStaff = isStaffRole(effectiveActor?.role);
  return {
    profiles: db
      .prepare('SELECT * FROM profiles ORDER BY created_at ASC')
      .all()
      .map((r) => mapProfile(r, { includeStaffFields: isStaff || effectiveActor?.id === r.id })),
    factories: getFactories(db, effectiveActor),
    suppliers: getSuppliers(db, effectiveActor),
    buyerRequests: db.prepare('SELECT * FROM buyer_requests ORDER BY created_at DESC').all().map((r) => ({
      id: r.id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name,
      buyerCompany: r.buyer_company,
      productType: r.product_type,
      description: r.description,
      quantity: r.quantity,
      unit: r.unit,
      targetPrice: r.target_price ?? undefined,
      currency: r.currency,
      deliveryDate: r.delivery_date,
      destinationMarket: r.destination_market,
      requiredCapabilities: parseJson(r.required_capabilities, []),
      status: r.status,
      attachmentUrl: r.attachment_url ?? undefined,
      quotationCount: r.quotation_count,
      createdAt: r.created_at,
    })),
    quotations: db.prepare('SELECT * FROM quotations ORDER BY created_at DESC').all().map((q) => ({
      id: q.id,
      buyerRequestId: q.buyer_request_id,
      factoryId: q.factory_id,
      factoryName: q.factory_name,
      submittedBy: q.submitted_by,
      quotedPrice: q.quoted_price,
      currency: q.currency,
      leadTimeDays: q.lead_time_days,
      validityDate: q.validity_date,
      terms: q.terms,
      status: q.status,
      createdAt: q.created_at,
    })),
    inquiries: db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all().map((i) => ({
      id: i.id,
      senderId: i.sender_id,
      senderName: i.sender_name,
      senderEmail: i.sender_email,
      senderCompany: i.sender_company ?? undefined,
      recipientId: i.recipient_id,
      factoryId: i.factory_id ?? undefined,
      factoryName: i.factory_name ?? undefined,
      supplierId: i.supplier_id ?? undefined,
      supplierName: i.supplier_name ?? undefined,
      buyerRequestId: i.buyer_request_id ?? undefined,
      subject: i.subject,
      message: i.message,
      status: i.status,
      createdAt: i.created_at,
    })),
    jobs: db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all().map((j) => ({
      id: j.id,
      employerId: j.employer_id,
      companyName: j.company_name,
      companyLogo: j.company_logo ?? undefined,
      title: j.title,
      department: j.department,
      location: j.location,
      employmentType: j.employment_type,
      experienceRequired: j.experience_required,
      salaryMin: j.salary_min ?? undefined,
      salaryMax: j.salary_max ?? undefined,
      currency: j.currency,
      deadline: j.deadline,
      description: j.description,
      requirements: parseJson(j.requirements, []),
      status: j.status,
      createdAt: j.created_at,
    })),
    applications: db.prepare('SELECT * FROM job_applications ORDER BY created_at DESC').all().map((a) => ({
      id: a.id,
      jobId: a.job_id,
      jobTitle: a.job_title,
      companyName: a.company_name,
      applicantId: a.applicant_id,
      applicantName: a.applicant_name,
      applicantEmail: a.applicant_email,
      applicantPhone: a.applicant_phone,
      resumeUrl: a.resume_url ?? undefined,
      resumeFileName: a.resume_file_name ?? undefined,
      coverLetter: a.cover_letter,
      status: a.status,
      createdAt: a.created_at,
    })),
    notifications: db.prepare('SELECT * FROM notifications ORDER BY created_at DESC').all().map((n) => ({
      id: n.id,
      userId: n.user_id,
      title: n.title,
      message: n.message,
      notificationType: n.notification_type,
      readAt: n.read_at ?? undefined,
      linkUrl: n.link_url ?? undefined,
      createdAt: n.created_at,
    })),
    auditLogs: isStaff
      ? db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 300').all().map((l) => ({
          id: l.id,
          actorId: l.actor_id,
          actorEmail: l.actor_email ?? undefined,
          actorName: l.actor_name,
          actorRole: l.actor_role ?? undefined,
          action: l.action,
          entityType: l.entity_type,
          entityId: l.entity_id,
          previousValue: l.previous_value ?? undefined,
          updatedValue: l.updated_value ?? undefined,
          actionResult: l.action_result ?? 'success',
          details: l.details ?? undefined,
          createdAt: l.created_at,
        }))
      : [],
    insights: db.prepare('SELECT * FROM industry_insights ORDER BY published_at DESC').all().map((ins) => ({
      id: ins.id,
      title: ins.title,
      category: ins.category,
      summary: ins.summary,
      content: ins.content,
      author: ins.author,
      source: ins.source,
      publishedAt: ins.published_at,
      readTime: ins.read_time,
      imageUrl: ins.image_url,
    })),
    savedFactoryIds: buyerId ? getSavedFactoryIds(db, buyerId) : [],
  };
}

export function getProfiles(db, actor = null) {
  const isStaff = isStaffRole(actor?.role);
  return db
    .prepare('SELECT * FROM profiles ORDER BY created_at ASC')
    .all()
    .map((r) => mapProfile(r, { includeStaffFields: isStaff || actor?.id === r.id }));
}

function getSessionTimeoutHours(db) {
  try {
    const row = db.prepare("SELECT value FROM site_settings WHERE key = 'sessionTimeoutHours'").get();
    const parsed = row ? Number(row.value) : 24;
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 720 ? parsed : 24;
  } catch {
    return 24;
  }
}

export function createUserSession(db, userRow, meta = {}) {
  const now = new Date();
  const hours = getSessionTimeoutHours(db);
  const ttlSec = Math.round(hours * 3600);
  const expiresAt = new Date(now.getTime() + ttlSec * 1000).toISOString();
  const sessionId = `sess-${crypto.randomUUID()}`;
  const token = signToken(
    {
      sid: sessionId,
      uid: userRow.id,
      role: userRow.role,
    },
    ttlSec
  );
  const tokenHash = hashSha256(token);

  db.prepare(`
    INSERT INTO user_sessions (id, user_id, token_hash, ip_address, user_agent, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(sessionId, userRow.id, tokenHash, meta.ipAddress ?? null, meta.userAgent ?? null, now.toISOString(), expiresAt);

  db.prepare('UPDATE profiles SET last_login_at = ?, updated_at = ? WHERE id = ?').run(
    now.toISOString(),
    now.toISOString(),
    userRow.id
  );

  return { token, sessionId, expiresAt };
}

export function getActorFromSessionToken(db, token) {
  const decoded = verifyToken(token);
  if (!decoded || !decoded.sid || !decoded.uid) return null;
  const tokenHash = hashSha256(token);
  const session = db
    .prepare('SELECT * FROM user_sessions WHERE id = ? AND token_hash = ? AND revoked_at IS NULL')
    .get(decoded.sid, tokenHash);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;

  const row = db
    .prepare('SELECT id, email, full_name, role, is_owner, permissions, account_status, mfa_enabled FROM profiles WHERE id = ?')
    .get(decoded.uid);
  if (!row || row.account_status === 'suspended') return null;

  const permissions = parseJson(row.permissions, []);
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    isOwner: Boolean(row.is_owner),
    permissions: getEffectivePermissions({ role: row.role, isOwner: Boolean(row.is_owner), permissions }),
    mfaEnabled: Boolean(row.mfa_enabled),
    sessionId: session.id,
  };
}

export function revokeSessionToken(db, token) {
  if (!token) return false;
  const tokenHash = hashSha256(token);
  const res = db
    .prepare('UPDATE user_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), tokenHash);
  return res.changes > 0;
}

export function signupProfile(db, payload, meta = {}) {
  try {
    const regSetting = db.prepare("SELECT value FROM site_settings WHERE key = 'allowPublicRegistration'").get();
    if (regSetting && regSetting.value === 'false') {
      return { error: 'Public account registration is currently disabled by site administrators.', status: 403 };
    }
  } catch {
    // ignore if table absent
  }

  const email = (payload.email || '').trim().toLowerCase();
  const fullName = (payload.fullName || '').trim();
  const password = payload.password || '';
  const allowedRoles = new Set(['factory', 'buyer', 'supplier', 'professional']);
  const role = allowedRoles.has(payload.role) ? payload.role : 'buyer';

  if (!email || !fullName) {
    return { error: 'Full name and email address are required.', status: 400 };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.', status: 400 };
  }

  const existing = db.prepare('SELECT id FROM profiles WHERE lower(email) = lower(?)').get(email);
  if (existing) {
    return { error: 'An account with this email already exists. Please sign in instead.', status: 409 };
  }

  const now = new Date().toISOString();
  const record = {
    id: `user-${Date.now()}`,
    email,
    fullName,
    role,
    companyName: (payload.companyName || '').trim() || null,
    phone: (payload.phone || '').trim() || null,
    country: (payload.country || '').trim() || (role === 'buyer' ? 'International' : 'Bangladesh'),
    passwordHash: hashPassword(password),
    accountStatus: 'active',
    buyerVerificationStatus: role === 'buyer' ? 'pending' : 'pending',
    avatarUrl: payload.avatarUrl ?? null,
    createdAt: now,
    updatedAt: now,
  };

  db.prepare(`
    INSERT INTO profiles (
      id, email, full_name, role, is_owner, permissions, company_name, phone, country,
      password_hash, account_status, buyer_verification_status, avatar_url, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.email,
    record.fullName,
    record.role,
    record.companyName,
    record.phone,
    record.country,
    record.passwordHash,
    record.accountStatus,
    record.buyerVerificationStatus,
    record.avatarUrl,
    record.createdAt,
    record.updatedAt
  );

  const insertedRow = db.prepare('SELECT * FROM profiles WHERE id = ?').get(record.id);
  const { token } = createUserSession(db, insertedRow, meta);

  return {
    status: 201,
    token,
    user: mapProfile(insertedRow, { includeStaffFields: true }),
  };
}

export function authenticateProfile(db, { email, password }, meta = {}) {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) {
    return { error: 'Email address is required.', status: 400 };
  }
  const row = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(normalized);
  if (!row) {
    return { error: 'No account found for that email. Please sign up first.', status: 401 };
  }
  if (row.account_status === 'suspended') {
    return { error: 'Your account has been suspended by an administrator.', status: 403 };
  }
  if (isStaffRole(row.role) && !row.password_hash) {
    return {
      error:
        'Administrator password is not configured yet. Set ADMIN_ROKY_PASSWORD / ADMIN_MTIASH_PASSWORD in .env.local or run "npm run admin:setup".',
      status: 403,
    };
  }
  if (row.password_hash) {
    if (!password || !verifyPassword(password, row.password_hash)) {
      return { error: 'Invalid email or password.', status: 401 };
    }
  }

  if (row.mfa_enabled === 1 && row.mfa_secret) {
    const mfaChallengeToken = signToken(
      {
        purpose: 'mfa_challenge',
        userId: row.id,
      },
      300
    );
    return {
      status: 200,
      mfaRequired: true,
      mfaChallengeToken,
      email: row.email,
      role: row.role,
    };
  }

  const { token } = createUserSession(db, row, meta);
  const fresh = db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id);
  return {
    status: 200,
    token,
    user: mapProfile(fresh, { includeStaffFields: true }),
  };
}

export function verifyMfaLoginChallenge(db, { mfaChallengeToken, code }, meta = {}) {
  const payload = verifyToken(mfaChallengeToken);
  if (!payload || payload.purpose !== 'mfa_challenge' || !payload.userId) {
    return { error: 'MFA challenge expired or invalid. Please sign in again.', status: 401 };
  }
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(payload.userId);
  if (!row || row.account_status === 'suspended') {
    return { error: 'Account is unavailable or suspended.', status: 403 };
  }
  if (!row.mfa_enabled || !row.mfa_secret) {
    return { error: 'MFA is not enabled for this account.', status: 400 };
  }

  const totpValid = verifyTotpCode(row.mfa_secret, code);
  let backupUsed = false;
  if (!totpValid) {
    const storedBackups = parseJson(row.mfa_backup_codes, []);
    const backupCheck = verifyAndConsumeBackupCode(code, storedBackups);
    if (!backupCheck.valid) {
      return { error: 'Invalid 2FA authenticator or backup code.', status: 401 };
    }
    backupUsed = true;
    db.prepare('UPDATE profiles SET mfa_backup_codes = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(backupCheck.remainingHashes),
      new Date().toISOString(),
      row.id
    );
  }

  const { token } = createUserSession(db, row, meta);
  const fresh = db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id);
  if (isStaffRole(row.role)) {
    writeAuditLog(db, {
      actorId: row.id,
      actorEmail: row.email,
      actorName: row.full_name,
      actorRole: row.role,
      action: backupUsed ? 'Admin Login Verified via Backup Code' : 'Admin Login Verified via 2FA',
      entityType: 'security',
      entityId: row.id,
      details: `Authenticated ${row.email} with 2FA.`,
      ipAddress: meta.ipAddress,
    });
  }
  return {
    status: 200,
    token,
    user: mapProfile(fresh, { includeStaffFields: true }),
  };
}

export function updateProfileAdmin(db, profileId, updates = {}, actor = {}) {
  if (!actor || !isStaffRole(actor.role)) {
    return { error: 'Forbidden: staff privileges required to update user accounts.', status: 403 };
  }
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  if (!existing) return { error: 'User profile not found.', status: 404 };

  // Never allow modifying the original Super Admin owner by another account
  if (existing.role === 'super_admin' || existing.is_owner === 1 || existing.email.toLowerCase() === OWNER_EMAIL) {
    if (updates.role !== undefined && updates.role !== 'super_admin') {
      return { error: 'Forbidden: the original Super Admin owner cannot be demoted or replaced.', status: 403 };
    }
    if (updates.accountStatus !== undefined && updates.accountStatus !== 'active') {
      return { error: 'Forbidden: the original Super Admin owner cannot be suspended.', status: 403 };
    }
    if (actor.id !== existing.id) {
      return { error: 'Forbidden: other admins cannot modify the Super Admin owner account.', status: 403 };
    }
  }

  const allowedRoles = new Set(['factory', 'buyer', 'supplier', 'professional', 'moderator', 'admin', 'super_admin']);
  const allowedStatuses = new Set(['active', 'suspended', 'pending']);

  const nextRole = updates.role !== undefined ? updates.role : existing.role;
  const nextStatus = updates.accountStatus !== undefined ? updates.accountStatus : existing.account_status;

  if (!allowedRoles.has(nextRole)) {
    return { error: 'Invalid role specified.', status: 400 };
  }
  if (!allowedStatuses.has(nextStatus)) {
    return { error: 'Invalid account status specified.', status: 400 };
  }

  // Only Super Admin can assign/change staff roles or modify another staff account
  if (nextRole !== existing.role) {
    if (nextRole === 'super_admin') {
      return { error: 'Forbidden: additional Super Admin accounts cannot be created or assigned.', status: 403 };
    }
    if ((STAFF_ROLES.has(nextRole) || STAFF_ROLES.has(existing.role)) && actor.role !== 'super_admin') {
      return { error: 'Forbidden: only the Super Admin owner can manage Admin or Moderator roles.', status: 403 };
    }
  }
  if (STAFF_ROLES.has(existing.role) && actor.role !== 'super_admin') {
    return { error: 'Forbidden: only the Super Admin owner can modify Admin or Moderator accounts.', status: 403 };
  }
  if (actor.id === profileId && nextStatus !== 'active') {
    return { error: 'You cannot suspend or deactivate your own active admin account.', status: 400 };
  }
  if (actor.id === profileId && !STAFF_ROLES.has(nextRole)) {
    return { error: 'You cannot remove staff privileges from your own active session.', status: 400 };
  }

  const now = new Date().toISOString();
  const changes = [];
  const prevPerms = parseJson(existing.permissions, []);
  const nextPerms =
    updates.permissions !== undefined
      ? normalizePermissionsForRole(nextRole, updates.permissions)
      : nextRole !== existing.role
        ? normalizePermissionsForRole(nextRole)
        : prevPerms;

  if (nextRole !== existing.role) changes.push(`role: ${existing.role} -> ${nextRole}`);
  if (nextStatus !== existing.account_status) changes.push(`status: ${existing.account_status} -> ${nextStatus}`);

  let auditLog = null;
  if (changes.length > 0 || updates.permissions !== undefined) {
    auditLog = writeAuditLog(db, {
      actorId: actor.id || 'system-admin',
      actorEmail: actor.email,
      actorName: actor.fullName || 'Administrator',
      actorRole: actor.role,
      action: `User Account Updated (${existing.full_name})`,
      entityType: STAFF_ROLES.has(nextRole) || STAFF_ROLES.has(existing.role) ? 'admin' : 'user',
      entityId: profileId,
      previousValue: JSON.stringify({ role: existing.role, accountStatus: existing.account_status }),
      updatedValue: JSON.stringify({ role: nextRole, accountStatus: nextStatus }),
      details: `${existing.email} updated (${changes.join(', ') || 'permissions adjusted'}).`,
      createdAt: now,
    });
  }

  runInTransaction(db, () => {
    db.prepare('UPDATE profiles SET role = ?, permissions = ?, account_status = ?, updated_at = ? WHERE id = ?').run(
      nextRole,
      JSON.stringify(nextPerms),
      nextStatus,
      now,
      profileId
    );
    if (nextStatus === 'suspended' || !STAFF_ROLES.has(nextRole)) {
      db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(
        now,
        profileId
      );
    }
  });

  const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  return { status: 200, profile: mapProfile(updated, { includeStaffFields: true }), auditLog };
}

export function upsertProfile(db, profile, actor = null) {
  const existing = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(profile.email);
  if (existing) {
    return mapProfile(existing, { includeStaffFields: isStaffRole(actor?.role) });
  }
  const allowedNonAdminRoles = new Set(['factory', 'buyer', 'supplier', 'professional']);
  const requestedRole = profile.role || 'buyer';
  const safeRole = allowedNonAdminRoles.has(requestedRole) ? requestedRole : 'buyer';

  const now = profile.createdAt || new Date().toISOString();
  const record = {
    id: profile.id || `user-${Date.now()}`,
    email: profile.email,
    fullName: profile.fullName || 'Registered User',
    role: safeRole,
    companyName: profile.companyName ?? null,
    phone: profile.phone ?? null,
    country: profile.country ?? (safeRole === 'buyer' ? 'International' : 'Bangladesh'),
    accountStatus: profile.accountStatus || 'active',
    avatarUrl: profile.avatarUrl ?? null,
    createdAt: now,
  };
  db.prepare(`
    INSERT INTO profiles (id, email, full_name, role, is_owner, permissions, company_name, phone, country, account_status, avatar_url, created_at, updated_at)
    VALUES (?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.email,
    record.fullName,
    record.role,
    record.companyName,
    record.phone,
    record.country,
    record.accountStatus,
    record.avatarUrl,
    record.createdAt,
    now
  );
  return {
    ...record,
    companyName: record.companyName ?? undefined,
    phone: record.phone ?? undefined,
    country: record.country ?? undefined,
    avatarUrl: record.avatarUrl ?? undefined,
  };
}

export function createFactory(db, factory, actor = {}) {
  const effectiveRole = actor?.role || 'factory';
  if (effectiveRole !== 'factory' && effectiveRole !== 'admin' && effectiveRole !== 'super_admin') {
    return { error: 'Only Factory Owners or Administrators can register a factory.', status: 403 };
  }

  if (!factory.name || !String(factory.name).trim() || !factory.district) {
    return { error: 'Factory name and district are required.', status: 400 };
  }

  const dup = checkDuplicateFactory(db, {
    name: factory.name,
    registrationNumber: factory.registrationNumber,
    district: factory.district,
  });
  if (dup.isDuplicate) {
    return { error: dup.reason, status: 409, duplicate: dup.existingFactory };
  }

  const now = new Date().toISOString();
  const id = factory.id || `fac-${Date.now()}`;
  const baseSlug = factory.slug || slugifyFactoryName(factory.name);
  const slugConflict = db.prepare('SELECT 1 FROM factories WHERE slug = ?').get(baseSlug);
  const slug = slugConflict ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  // Never allow non-admins to self-verify on creation
  const isAdmin = effectiveRole === 'admin' || effectiveRole === 'super_admin';
  const requestedStatus = factory.verificationStatus === 'draft' ? 'draft' : 'submitted';
  const verificationStatus = isAdmin && ALLOWED_FACTORY_STATUSES.has(factory.verificationStatus)
    ? factory.verificationStatus
    : requestedStatus;

  const ownerId = isAdmin && factory.ownerId ? factory.ownerId : (actor?.id || factory.ownerId || 'unknown');
  const completionPercentage = computeFactoryCompletion(factory);
  const coverImage =
    (factory.gallery || []).find((g) => g.isCover)?.imageUrl ||
    factory.coverImage ||
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80';
  const images =
    (factory.gallery || []).length > 0
      ? factory.gallery.map((g) => g.imageUrl)
      : (factory.images || []);

  const record = {
    ...factory,
    id,
    ownerId,
    slug,
    verificationStatus,
    completionPercentage,
    coverImage,
    images,
    complianceScore: Number(factory.complianceScore) || 60,
    yearEstablished: Number(factory.yearEstablished) || new Date().getFullYear(),
    totalWorkers: Number(factory.totalWorkers) || 1,
    createdAt: factory.createdAt || now,
    updatedAt: now,
  };

  const log = {
    id: `log-${Date.now()}`,
    actorId: actor?.id || ownerId,
    actorName: actor?.fullName || 'Factory Owner',
    action: verificationStatus === 'draft' ? 'Saved Factory Draft' : 'Submitted Factory Registration',
    entityType: 'factory',
    entityId: record.id,
    details: `Factory "${record.name}" (${record.district}) saved as ${verificationStatus}.`,
    createdAt: now,
  };

  const vLogId = `vlog-${Date.now()}`;

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO factories (
        id, owner_id, name, slug, tagline, description, registration_number, ownership_type,
        factory_type, address, division, district, upazila, industrial_area, google_maps_url,
        manufacturing_types, year_established, total_workers, building_area_sqft,
        authorized_person_name, authorized_person_designation, compliance_score,
        completion_percentage, website, contact_email, contact_phone, verification_status,
        admin_remarks, cover_image, logo_url, intro_video_url, profile_pdf_url, brochure_url,
        production_lines, working_shifts, export_countries, sample_development,
        custom_manufacturing, images, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.ownerId,
      record.name,
      record.slug,
      record.tagline || '',
      record.description || '',
      record.registrationNumber ?? null,
      record.ownershipType ?? null,
      record.factoryType ?? null,
      record.address || '',
      record.division ?? null,
      record.district || '',
      record.upazila ?? null,
      record.industrialArea ?? null,
      record.googleMapsUrl ?? null,
      JSON.stringify(record.manufacturingTypes || []),
      record.yearEstablished,
      record.totalWorkers,
      record.buildingAreaSqft ?? null,
      record.authorizedPersonName ?? null,
      record.authorizedPersonDesignation ?? null,
      record.complianceScore,
      record.completionPercentage,
      record.website ?? null,
      record.contactEmail || '',
      record.contactPhone || '',
      record.verificationStatus,
      null,
      record.coverImage,
      record.logoUrl ?? null,
      record.introVideoUrl ?? null,
      record.profilePdfUrl ?? null,
      record.brochureUrl ?? null,
      record.productionLines ?? null,
      record.workingShifts ?? null,
      JSON.stringify(record.exportCountries || []),
      record.sampleDevelopment ? 1 : 0,
      record.customManufacturing ? 1 : 0,
      JSON.stringify(record.images),
      record.createdAt,
      record.updatedAt
    );

    insertNormalizedFactoryChildren(db, record.id, record, { isAdmin });

    db.prepare(`
      INSERT INTO factory_verification_logs (
        id, factory_id, actor_id, actor_name, action, previous_status, new_status,
        target_type, target_id, remarks, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      vLogId,
      record.id,
      log.actorId,
      log.actorName,
      log.action,
      null,
      record.verificationStatus,
      'factory',
      record.id,
      log.details,
      now
    );

    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(log.id, log.actorId, log.actorName, log.action, log.entityType, log.entityId, log.details, log.createdAt);
  });

  const persisted = getNormalizedFactories(db, { id: ownerId, role: effectiveRole }).find((f) => f.id === record.id) || record;
  return { factory: persisted, auditLog: log };
}

export function updateFactory(db, factory, actor = null) {
  const existing = db.prepare('SELECT * FROM factories WHERE id = ?').get(factory.id);
  if (!existing) {
    return { error: 'Factory not found.', status: 404 };
  }

  const isAdmin = actor?.role === 'admin' || actor?.role === 'super_admin';
  if (actor && !isAdmin && existing.owner_id !== actor.id) {
    return { error: 'Forbidden: you do not own this factory profile.', status: 403 };
  }

  const dup = checkDuplicateFactory(db, {
    name: factory.name || existing.name,
    registrationNumber: factory.registrationNumber,
    district: factory.district || existing.district,
    excludeId: factory.id,
  });
  if (dup.isDuplicate) {
    return { error: dup.reason, status: 409, duplicate: dup.existingFactory };
  }

  const now = new Date().toISOString();

  // Protect verification status from frontend tampering
  let nextStatus = existing.verification_status;
  if (isAdmin && ALLOWED_FACTORY_STATUSES.has(factory.verificationStatus)) {
    nextStatus = factory.verificationStatus;
  } else if (factory.verificationStatus === 'draft' && existing.verification_status === 'draft') {
    nextStatus = 'draft';
  } else if (factory.verificationStatus === 'submitted' && (existing.verification_status === 'draft' || existing.verification_status === 'needs_correction')) {
    nextStatus = 'submitted';
  }

  const existingCertRows = db.prepare('SELECT * FROM factory_certifications WHERE factory_id = ?').all(factory.id);
  const existingCertMap = new Map(existingCertRows.map((c) => [c.id, c]));
  const existingDocRows = db.prepare('SELECT * FROM factory_documents WHERE factory_id = ?').all(factory.id);
  const existingDocMap = new Map(existingDocRows.map((d) => [d.id, d]));

  const coverImage =
    (factory.gallery || []).find((g) => g.isCover)?.imageUrl ||
    factory.coverImage ||
    existing.cover_image;
  const images =
    (factory.gallery || []).length > 0
      ? factory.gallery.map((g) => g.imageUrl)
      : (factory.images || []);

  const updated = {
    ...factory,
    ownerId: existing.owner_id,
    verificationStatus: nextStatus,
    completionPercentage: computeFactoryCompletion(factory),
    coverImage,
    images,
    updatedAt: now,
  };

  runInTransaction(db, () => {
    db.prepare(`
      UPDATE factories SET
        name = ?, slug = ?, tagline = ?, description = ?, registration_number = ?,
        ownership_type = ?, factory_type = ?, address = ?, division = ?, district = ?,
        upazila = ?, industrial_area = ?, google_maps_url = ?, manufacturing_types = ?,
        year_established = ?, total_workers = ?, building_area_sqft = ?,
        authorized_person_name = ?, authorized_person_designation = ?, compliance_score = ?,
        completion_percentage = ?, website = ?, contact_email = ?, contact_phone = ?,
        verification_status = ?, cover_image = ?, logo_url = ?, intro_video_url = ?,
        profile_pdf_url = ?, brochure_url = ?, production_lines = ?, working_shifts = ?,
        export_countries = ?, sample_development = ?, custom_manufacturing = ?,
        images = ?, updated_at = ?
      WHERE id = ?
    `).run(
      updated.name,
      updated.slug || existing.slug,
      updated.tagline || '',
      updated.description || '',
      updated.registrationNumber ?? null,
      updated.ownershipType ?? null,
      updated.factoryType ?? null,
      updated.address || '',
      updated.division ?? null,
      updated.district || '',
      updated.upazila ?? null,
      updated.industrialArea ?? null,
      updated.googleMapsUrl ?? null,
      JSON.stringify(updated.manufacturingTypes || []),
      Number(updated.yearEstablished) || existing.year_established,
      Number(updated.totalWorkers) || existing.total_workers,
      updated.buildingAreaSqft ?? null,
      updated.authorizedPersonName ?? null,
      updated.authorizedPersonDesignation ?? null,
      Number(updated.complianceScore) ?? existing.compliance_score,
      updated.completionPercentage,
      updated.website ?? null,
      updated.contactEmail || '',
      updated.contactPhone || '',
      updated.verificationStatus,
      updated.coverImage || '',
      updated.logoUrl ?? null,
      updated.introVideoUrl ?? null,
      updated.profilePdfUrl ?? null,
      updated.brochureUrl ?? null,
      updated.productionLines ?? null,
      updated.workingShifts ?? null,
      JSON.stringify(updated.exportCountries || []),
      updated.sampleDevelopment ? 1 : 0,
      updated.customManufacturing ? 1 : 0,
      JSON.stringify(updated.images || []),
      updated.updatedAt,
      updated.id
    );

    db.prepare('DELETE FROM factory_products WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_capabilities WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_machinery WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_certifications WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM certifications WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_infrastructure WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_gallery WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_documents WHERE factory_id = ?').run(updated.id);

    insertNormalizedFactoryChildren(db, updated.id, updated, {
      isAdmin,
      existingCertMap,
      existingDocMap,
    });

    if (nextStatus !== existing.verification_status) {
      db.prepare(`
        INSERT INTO factory_verification_logs (
          id, factory_id, actor_id, actor_name, action, previous_status, new_status,
          target_type, target_id, remarks, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `vlog-${Date.now()}`,
        updated.id,
        actor?.id || existing.owner_id,
        actor?.fullName || 'Factory Owner',
        `Factory status changed to ${nextStatus}`,
        existing.verification_status,
        nextStatus,
        'factory',
        updated.id,
        'Submitted updated factory profile for compliance review.',
        now
      );
    }
  });

  return getNormalizedFactories(db, actor || { id: existing.owner_id, role: 'factory' }).find((f) => f.id === updated.id) || updated;
}

export function updateFactoryVerification(db, factoryId, status, auditNote, actor = {}) {
  const target = db.prepare('SELECT id, name, owner_id, verification_status FROM factories WHERE id = ?').get(factoryId);
  if (!target) return null;
  if (!ALLOWED_FACTORY_STATUSES.has(status)) {
    return { error: 'Invalid verification status.', status: 400 };
  }

  const now = new Date().toISOString();
  const log = {
    id: `log-${Date.now()}`,
    actorId: actor.id || 'system-admin',
    actorName: actor.fullName || 'Administrator',
    action: `Factory Verification Status Changed to: ${status.toUpperCase()}`,
    entityType: 'factory',
    entityId: factoryId,
    details: auditNote || `Status updated for ${target.name}.`,
    createdAt: now,
  };
  const vLog = {
    id: `vlog-${Date.now()}`,
    factoryId,
    actorId: log.actorId,
    actorName: log.actorName,
    action: `Profile ${status.replace('_', ' ')}`,
    previousStatus: target.verification_status,
    newStatus: status,
    targetType: 'factory',
    targetId: factoryId,
    remarks: auditNote || `Status updated for ${target.name}.`,
    createdAt: now,
  };

  let notification = null;
  if (target.owner_id) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: target.owner_id,
      title: `Factory Verification Update: ${status.replace('_', ' ')}`,
      message: `Your factory profile "${target.name}" is now ${status.replace('_', ' ')}.${auditNote ? ` Remarks: ${auditNote}` : ''}`,
      notificationType: 'verification',
      linkUrl: '/dashboard/factory',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare('UPDATE factories SET verification_status = ?, admin_remarks = ?, updated_at = ? WHERE id = ?').run(
      status,
      auditNote ?? null,
      now,
      factoryId
    );
    db.prepare(`
      INSERT INTO factory_verification_logs (
        id, factory_id, actor_id, actor_name, action, previous_status, new_status,
        target_type, target_id, remarks, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      vLog.id, vLog.factoryId, vLog.actorId, vLog.actorName, vLog.action,
      vLog.previousStatus, vLog.newStatus, vLog.targetType, vLog.targetId,
      vLog.remarks, vLog.createdAt
    );
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(log.id, log.actorId, log.actorName, log.action, log.entityType, log.entityId, log.details, log.createdAt);

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { updatedAt: now, auditLog: log, verificationLog: vLog, notification };
}

export function verifyCertification(db, factoryId, certId, status, remarks, actor = {}) {
  const cert = db.prepare('SELECT * FROM factory_certifications WHERE id = ? AND factory_id = ?').get(certId, factoryId);
  const fac = db.prepare('SELECT id, name, owner_id FROM factories WHERE id = ?').get(factoryId);
  if (!cert || !fac) return null;
  if (!ALLOWED_FACTORY_STATUSES.has(status)) {
    return { error: 'Invalid certification verification status.', status: 400 };
  }

  const now = new Date().toISOString();
  const actorId = actor.id || 'system-admin';
  const actorName = actor.fullName || 'Administrator';
  const vLog = {
    id: `vlog-${Date.now()}`,
    factoryId,
    actorId,
    actorName,
    action: `Certification "${cert.certification_name}" marked ${status.replace('_', ' ')}`,
    previousStatus: cert.verification_status,
    newStatus: status,
    targetType: 'certification',
    targetId: certId,
    remarks: remarks || null,
    createdAt: now,
  };
  const auditLog = {
    id: `log-${Date.now()}`,
    actorId,
    actorName,
    action: `Certification ${status.toUpperCase()}: ${cert.certification_name}`,
    entityType: 'certification',
    entityId: certId,
    details: `${fac.name} — ${remarks || `Marked as ${status}`}`,
    createdAt: now,
  };

  let notification = null;
  if (fac.owner_id) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: fac.owner_id,
      title: `Certification Review: ${cert.certification_name}`,
      message: `Your ${cert.certification_name} certificate for "${fac.name}" was marked ${status.replace('_', ' ')}.${remarks ? ` Note: ${remarks}` : ''}`,
      notificationType: 'verification',
      linkUrl: '/dashboard/factory',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare(`
      UPDATE factory_certifications
      SET verification_status = ?, admin_remarks = ?, verified_by = ?, verified_at = ?
      WHERE id = ? AND factory_id = ?
    `).run(status, remarks ?? null, actorName, status === 'verified' ? now : null, certId, factoryId);

    db.prepare('UPDATE certifications SET verification_status = ? WHERE id = ? AND factory_id = ?').run(
      status,
      certId,
      factoryId
    );

    // Recalculate factory compliance score based on verified certifications ratio
    const allCerts = db.prepare('SELECT verification_status FROM factory_certifications WHERE factory_id = ?').all(factoryId);
    const verifiedCount = allCerts.filter((c) => c.verification_status === 'verified').length;
    const score = allCerts.length > 0 ? Math.min(100, 60 + Math.round((verifiedCount / allCerts.length) * 40)) : 60;
    db.prepare('UPDATE factories SET compliance_score = ?, updated_at = ? WHERE id = ?').run(score, now, factoryId);

    db.prepare(`
      INSERT INTO factory_verification_logs (
        id, factory_id, actor_id, actor_name, action, previous_status, new_status,
        target_type, target_id, remarks, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      vLog.id, vLog.factoryId, vLog.actorId, vLog.actorName, vLog.action,
      vLog.previousStatus, vLog.newStatus, vLog.targetType, vLog.targetId,
      vLog.remarks, vLog.createdAt
    );

    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(auditLog.id, auditLog.actorId, auditLog.actorName, auditLog.action, auditLog.entityType, auditLog.entityId, auditLog.details, auditLog.createdAt);

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { updatedAt: now, auditLog, verificationLog: vLog, notification };
}

export function verifyFactoryDocument(db, factoryId, docId, status, remarks, actor = {}) {
  const doc = db.prepare('SELECT * FROM factory_documents WHERE id = ? AND factory_id = ?').get(docId, factoryId);
  const fac = db.prepare('SELECT id, name, owner_id FROM factories WHERE id = ?').get(factoryId);
  if (!doc || !fac) return null;
  if (!ALLOWED_FACTORY_STATUSES.has(status)) {
    return { error: 'Invalid document verification status.', status: 400 };
  }

  const now = new Date().toISOString();
  const actorId = actor.id || 'system-admin';
  const actorName = actor.fullName || 'Administrator';
  const vLog = {
    id: `vlog-${Date.now()}`,
    factoryId,
    actorId,
    actorName,
    action: `Document "${doc.document_type}" marked ${status.replace('_', ' ')}`,
    previousStatus: doc.verification_status,
    newStatus: status,
    targetType: 'document',
    targetId: docId,
    remarks: remarks || null,
    createdAt: now,
  };
  const auditLog = {
    id: `log-${Date.now()}`,
    actorId,
    actorName,
    action: `Document ${status.toUpperCase()}: ${doc.document_type}`,
    entityType: 'document',
    entityId: docId,
    details: `${fac.name} — ${remarks || `Marked as ${status}`}`,
    createdAt: now,
  };

  let notification = null;
  if (fac.owner_id) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: fac.owner_id,
      title: `Document Review: ${doc.document_type}`,
      message: `Your "${doc.document_type}" for "${fac.name}" was marked ${status.replace('_', ' ')}.${remarks ? ` Note: ${remarks}` : ''}`,
      notificationType: 'verification',
      linkUrl: '/dashboard/factory',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare(`
      UPDATE factory_documents
      SET verification_status = ?, admin_remarks = ?, verified_by = ?, verified_at = ?
      WHERE id = ? AND factory_id = ?
    `).run(status, remarks ?? null, actorName, status === 'verified' ? now : null, docId, factoryId);

    db.prepare(`
      INSERT INTO factory_verification_logs (
        id, factory_id, actor_id, actor_name, action, previous_status, new_status,
        target_type, target_id, remarks, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      vLog.id, vLog.factoryId, vLog.actorId, vLog.actorName, vLog.action,
      vLog.previousStatus, vLog.newStatus, vLog.targetType, vLog.targetId,
      vLog.remarks, vLog.createdAt
    );

    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(auditLog.id, auditLog.actorId, auditLog.actorName, auditLog.action, auditLog.entityType, auditLog.entityId, auditLog.details, auditLog.createdAt);

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { updatedAt: now, auditLog, verificationLog: vLog, notification };
}

export function createSupplier(db, supplier) {
  const now = new Date().toISOString();
  const record = {
    ...supplier,
    id: supplier.id || `sup-${Date.now()}`,
    products: supplier.products || [],
    createdAt: supplier.createdAt || now,
  };

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO suppliers (
        id, owner_id, company_name, category, description, address, district,
        verification_status, contact_email, contact_phone, logo_url, cover_image, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.ownerId,
      record.companyName,
      record.category,
      record.description || '',
      record.address || '',
      record.district || '',
      record.verificationStatus || 'pending',
      record.contactEmail || '',
      record.contactPhone || '',
      record.logoUrl ?? null,
      record.coverImage ?? null,
      record.createdAt
    );

    const insertProduct = db.prepare(`
      INSERT INTO supplier_products (
        id, supplier_id, product_name, category, description, minimum_order_quantity, unit, lead_time, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of record.products) {
      insertProduct.run(
        p.id,
        record.id,
        p.productName,
        p.category,
        p.description || '',
        p.minimumOrderQuantity ?? 1,
        p.unit || 'pcs',
        p.leadTime || '',
        p.imageUrl ?? null
      );
    }
  });

  return record;
}

export function addSupplierProduct(db, supplierId, product) {
  const record = {
    ...product,
    id: product.id || `sp-${Date.now()}`,
    supplierId,
  };
  db.prepare(`
    INSERT INTO supplier_products (
      id, supplier_id, product_name, category, description, minimum_order_quantity, unit, lead_time, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    supplierId,
    record.productName,
    record.category,
    record.description || '',
    record.minimumOrderQuantity ?? 1,
    record.unit || 'pcs',
    record.leadTime || '',
    record.imageUrl ?? null
  );
  return record;
}

export function updateSupplierVerification(db, supplierId, status, auditNote, actor = {}) {
  const target = db.prepare('SELECT id, company_name, owner_id FROM suppliers WHERE id = ?').get(supplierId);
  if (!target) return null;

  const now = new Date().toISOString();
  const log = {
    id: `log-${Date.now()}`,
    actorId: actor.id || 'system-admin',
    actorName: actor.fullName || 'Administrator',
    action: `Supplier Verification Status Changed to: ${status.toUpperCase()}`,
    entityType: 'supplier',
    entityId: supplierId,
    details: auditNote || `Status updated for ${target.company_name}.`,
    createdAt: now,
  };

  let notification = null;
  if (target.owner_id) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: target.owner_id,
      title: `Supplier Verification Update: ${status}`,
      message: `Your supplier profile "${target.company_name}" has been marked as ${status}.${auditNote ? ` Note: ${auditNote}` : ''}`,
      notificationType: 'verification',
      linkUrl: '/dashboard/supplier',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare('UPDATE suppliers SET verification_status = ? WHERE id = ?').run(status, supplierId);
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(log.id, log.actorId, log.actorName, log.action, log.entityType, log.entityId, log.details, log.createdAt);

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { id: supplierId, status, auditLog: log, notification };
}

export function updateRfqStatus(db, rfqId, status, actor = {}) {
  const target = db.prepare('SELECT id, product_type, buyer_company FROM buyer_requests WHERE id = ?').get(rfqId);
  if (!target) return null;

  const allowed = new Set(['open', 'under_review', 'awarded', 'closed']);
  if (!allowed.has(status)) return { error: 'Invalid RFQ status.', status: 400 };

  const now = new Date().toISOString();
  const auditLog = {
    id: `log-${Date.now()}`,
    actorId: actor.id || 'system-admin',
    actorName: actor.fullName || 'Administrator',
    action: `RFQ Status Changed to: ${status.toUpperCase()}`,
    entityType: 'rfq',
    entityId: rfqId,
    details: `${target.product_type} (${target.buyer_company}) marked as ${status}.`,
    createdAt: now,
  };

  runInTransaction(db, () => {
    db.prepare('UPDATE buyer_requests SET status = ? WHERE id = ?').run(status, rfqId);
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(auditLog.id, auditLog.actorId, auditLog.actorName, auditLog.action, auditLog.entityType, auditLog.entityId, auditLog.details, auditLog.createdAt);
  });

  return { id: rfqId, status, auditLog };
}

export function createRfq(db, rfq) {
  const now = new Date().toISOString();
  const record = {
    ...rfq,
    id: rfq.id || `rfq-${Date.now()}`,
    quotationCount: 0,
    createdAt: rfq.createdAt || now,
  };
  const notification = {
    id: `notif-${Date.now()}`,
    userId: 'user-factory-1',
    title: 'New RFQ Submitted in Your Category',
    message: `${record.buyerCompany} submitted an RFQ for ${record.quantity.toLocaleString()} pcs ${record.productType}.`,
    notificationType: 'rfq',
    linkUrl: '/dashboard/factory',
    createdAt: now,
  };

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO buyer_requests (
        id, buyer_id, buyer_name, buyer_company, product_type, description, quantity, unit,
        target_price, currency, delivery_date, destination_market, required_capabilities,
        status, attachment_url, quotation_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.buyerId,
      record.buyerName,
      record.buyerCompany,
      record.productType,
      record.description,
      record.quantity,
      record.unit || 'pcs',
      record.targetPrice ?? null,
      record.currency || 'USD',
      record.deliveryDate,
      record.destinationMarket,
      JSON.stringify(record.requiredCapabilities || []),
      record.status || 'open',
      record.attachmentUrl ?? null,
      0,
      record.createdAt
    );

    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
  });

  return { rfq: record, notification };
}

export function createQuotation(db, quote) {
  const now = new Date().toISOString();
  const record = {
    ...quote,
    id: quote.id || `quote-${Date.now()}`,
    status: quote.status || 'submitted',
    createdAt: quote.createdAt || now,
  };

  const targetRfq = db.prepare('SELECT buyer_id FROM buyer_requests WHERE id = ?').get(record.buyerRequestId);
  let notification = null;
  if (targetRfq) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: targetRfq.buyer_id,
      title: 'New Quotation Received',
      message: `${record.factoryName} submitted a quote of ${record.quotedPrice} ${record.currency}/pc for your RFQ.`,
      notificationType: 'quotation',
      linkUrl: '/dashboard/buyer',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO quotations (
        id, buyer_request_id, factory_id, factory_name, submitted_by, quoted_price,
        currency, lead_time_days, validity_date, terms, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.buyerRequestId,
      record.factoryId,
      record.factoryName,
      record.submittedBy,
      record.quotedPrice,
      record.currency || 'USD',
      record.leadTimeDays,
      record.validityDate,
      record.terms,
      record.status,
      record.createdAt
    );

    db.prepare('UPDATE buyer_requests SET quotation_count = quotation_count + 1 WHERE id = ?').run(record.buyerRequestId);

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { quotation: record, notification };
}

export function updateQuotationStatus(db, quoteId, status) {
  db.prepare('UPDATE quotations SET status = ? WHERE id = ?').run(status, quoteId);
}

export function createInquiry(db, inquiry) {
  const now = new Date().toISOString();
  const record = {
    ...inquiry,
    id: inquiry.id || `inq-${Date.now()}`,
    status: inquiry.status || 'pending',
    createdAt: inquiry.createdAt || now,
  };
  const notification = {
    id: `notif-${Date.now()}`,
    userId: record.recipientId,
    title: 'New Business Inquiry Received',
    message: `${record.senderName} (${record.senderCompany || 'Buyer'}): "${record.subject}"`,
    notificationType: 'inquiry',
    linkUrl: record.recipientId === 'user-factory-1' ? '/dashboard/factory' : '/dashboard/buyer',
    createdAt: now,
  };

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO inquiries (
        id, sender_id, sender_name, sender_email, sender_company, recipient_id,
        factory_id, factory_name, supplier_id, supplier_name, buyer_request_id,
        subject, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.senderId,
      record.senderName,
      record.senderEmail,
      record.senderCompany ?? null,
      record.recipientId,
      record.factoryId ?? null,
      record.factoryName ?? null,
      record.supplierId ?? null,
      record.supplierName ?? null,
      record.buyerRequestId ?? null,
      record.subject,
      record.message,
      record.status,
      record.createdAt
    );

    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
  });

  return { inquiry: record, notification };
}

export function updateInquiryStatus(db, inquiryId, status) {
  db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, inquiryId);
}

export function getSavedFactoryIds(db, buyerId) {
  return db
    .prepare('SELECT factory_id FROM saved_factories WHERE buyer_id = ? ORDER BY created_at DESC')
    .all(buyerId)
    .map((r) => r.factory_id);
}

export function toggleSavedFactory(db, buyerId, factoryId) {
  const existing = db
    .prepare('SELECT 1 FROM saved_factories WHERE buyer_id = ? AND factory_id = ?')
    .get(buyerId, factoryId);

  if (existing) {
    db.prepare('DELETE FROM saved_factories WHERE buyer_id = ? AND factory_id = ?').run(buyerId, factoryId);
  } else {
    db.prepare('INSERT INTO saved_factories (buyer_id, factory_id, created_at) VALUES (?, ?, ?)').run(
      buyerId,
      factoryId,
      new Date().toISOString()
    );
  }
  return getSavedFactoryIds(db, buyerId);
}

export function createJob(db, job) {
  const now = new Date().toISOString();
  const record = {
    ...job,
    id: job.id || `job-${Date.now()}`,
    status: job.status || 'active',
    createdAt: job.createdAt || now,
  };
  db.prepare(`
    INSERT INTO jobs (
      id, employer_id, company_name, company_logo, title, department, location,
      employment_type, experience_required, salary_min, salary_max, currency,
      deadline, description, requirements, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.employerId,
    record.companyName,
    record.companyLogo ?? null,
    record.title,
    record.department,
    record.location,
    record.employmentType || 'Full-time',
    record.experienceRequired,
    record.salaryMin ?? null,
    record.salaryMax ?? null,
    record.currency || 'BDT',
    record.deadline,
    record.description,
    JSON.stringify(record.requirements || []),
    record.status,
    record.createdAt
  );
  return record;
}

export function updateJobStatus(db, jobId, status, actor = {}) {
  const target = db.prepare('SELECT id, title, company_name FROM jobs WHERE id = ?').get(jobId);
  if (!target) return null;

  const allowed = new Set(['active', 'closed', 'draft']);
  if (!allowed.has(status)) return { error: 'Invalid job status.', status: 400 };

  const now = new Date().toISOString();
  const auditLog = {
    id: `log-${Date.now()}`,
    actorId: actor.id || 'system-admin',
    actorName: actor.fullName || 'Administrator',
    action: `Job Listing Status Changed to: ${status.toUpperCase()}`,
    entityType: 'job',
    entityId: jobId,
    details: `${target.title} (${target.company_name}) marked as ${status}.`,
    createdAt: now,
  };

  runInTransaction(db, () => {
    db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(status, jobId);
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(auditLog.id, auditLog.actorId, auditLog.actorName, auditLog.action, auditLog.entityType, auditLog.entityId, auditLog.details, auditLog.createdAt);
  });

  return { id: jobId, status, auditLog };
}

export function createJobApplication(db, application) {
  const now = new Date().toISOString();
  const record = {
    ...application,
    id: application.id || `app-${Date.now()}`,
    status: application.status || 'submitted',
    createdAt: application.createdAt || now,
  };

  const targetJob = db.prepare('SELECT employer_id, title FROM jobs WHERE id = ?').get(record.jobId);
  let notification = null;
  if (targetJob) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: targetJob.employer_id,
      title: 'New Job Application Submitted',
      message: `${record.applicantName} applied for "${targetJob.title}".`,
      notificationType: 'job',
      linkUrl: '/dashboard/factory',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO job_applications (
        id, job_id, job_title, company_name, applicant_id, applicant_name,
        applicant_email, applicant_phone, resume_url, resume_file_name,
        cover_letter, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.jobId,
      record.jobTitle,
      record.companyName,
      record.applicantId,
      record.applicantName,
      record.applicantEmail,
      record.applicantPhone,
      record.resumeUrl ?? null,
      record.resumeFileName ?? null,
      record.coverLetter,
      record.status,
      record.createdAt
    );

    if (notification) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(notification.id, notification.userId, notification.title, notification.message, notification.notificationType, notification.linkUrl, notification.createdAt);
    }
  });

  return { application: record, notification };
}

export function markNotificationRead(db, notificationId) {
  const readAt = new Date().toISOString();
  db.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(readAt, notificationId);
  return readAt;
}

export function resetDatabase(db, buyerId) {
  seedDatabase(db);
  return getBootstrapData(db, buyerId);
}
