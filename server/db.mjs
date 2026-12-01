import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const defaultDbPath = path.join(rootDir, 'database', 'linkrmg.db');
const schemaPath = path.join(rootDir, 'database', 'schema.sql');
const seedPath = path.join(rootDir, 'src', 'lib', 'seedData.json');

let dbInstance = null;

function parseJson(value, fallback) {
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
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // Ensure password_hash column exists on pre-existing databases
  const profileCols = db.prepare('PRAGMA table_info(profiles)').all().map((c) => c.name);
  if (!profileCols.includes('password_hash')) {
    db.exec('ALTER TABLE profiles ADD COLUMN password_hash TEXT');
  }

  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM factories').get().count;
  if (existingCount === 0) {
    seedDatabase(db);
  }

  dbInstance = db;
  return db;
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function runInTransaction(db, fn) {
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

  return runInTransaction(db, () => {
    const clearOrder = [
      'saved_factories',
      'job_applications',
      'quotations',
      'inquiries',
      'notifications',
      'audit_logs',
      'factory_capabilities',
      'factory_machinery',
      'certifications',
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
      INSERT INTO profiles (id, email, full_name, role, company_name, phone, account_status, avatar_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of seed.profiles) {
      insertProfile.run(
        p.id,
        p.email,
        p.fullName,
        p.role,
        p.companyName ?? null,
        p.phone ?? null,
        p.accountStatus || 'active',
        p.avatarUrl ?? null,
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
      insertFactoryChildren(db, f.id, f.capabilities, f.machinery, f.certifications);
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
}

function mapProfile(row) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    companyName: row.company_name ?? undefined,
    phone: row.phone ?? undefined,
    accountStatus: row.account_status,
    avatarUrl: row.avatar_url ?? undefined,
    createdAt: row.created_at,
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

export function getFactories(db) {
  const rows = db.prepare('SELECT * FROM factories ORDER BY created_at DESC').all();
  const caps = db.prepare('SELECT * FROM factory_capabilities').all();
  const macs = db.prepare('SELECT * FROM factory_machinery').all();
  const certs = db.prepare('SELECT * FROM certifications').all();

  const capsByFactory = new Map();
  for (const c of caps) {
    if (!capsByFactory.has(c.factory_id)) capsByFactory.set(c.factory_id, []);
    capsByFactory.get(c.factory_id).push({
      id: c.id,
      factoryId: c.factory_id,
      productCategory: c.product_category,
      monthlyCapacity: c.monthly_capacity,
      capacityUnit: c.capacity_unit,
      minimumOrderQuantity: c.minimum_order_quantity,
      leadTimeDays: c.lead_time_days,
    });
  }

  const macsByFactory = new Map();
  for (const m of macs) {
    if (!macsByFactory.has(m.factory_id)) macsByFactory.set(m.factory_id, []);
    macsByFactory.get(m.factory_id).push({
      id: m.id,
      factoryId: m.factory_id,
      machineType: m.machine_type,
      brandModel: m.brand_model ?? undefined,
      quantity: m.quantity,
      operationalStatus: m.operational_status,
      notes: m.notes ?? undefined,
    });
  }

  const certsByFactory = new Map();
  for (const cert of certs) {
    if (!certsByFactory.has(cert.factory_id)) certsByFactory.set(cert.factory_id, []);
    certsByFactory.get(cert.factory_id).push({
      id: cert.id,
      factoryId: cert.factory_id,
      certificationType: cert.certification_type,
      issuer: cert.issuer,
      issueDate: cert.issue_date,
      expiryDate: cert.expiry_date,
      verificationStatus: cert.verification_status,
      documentPath: cert.document_path ?? undefined,
    });
  }

  return rows.map((row) =>
    mapFactory(
      row,
      capsByFactory.get(row.id) || [],
      macsByFactory.get(row.id) || [],
      certsByFactory.get(row.id) || []
    )
  );
}

export function getSuppliers(db) {
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY created_at DESC').all();
  const products = db.prepare('SELECT * FROM supplier_products').all();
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
  return rows.map((s) => ({
    id: s.id,
    ownerId: s.owner_id,
    companyName: s.company_name,
    category: s.category,
    description: s.description,
    address: s.address,
    district: s.district,
    verificationStatus: s.verification_status,
    contactEmail: s.contact_email,
    contactPhone: s.contact_phone,
    logoUrl: s.logo_url ?? undefined,
    coverImage: s.cover_image ?? undefined,
    products: productsBySupplier.get(s.id) || [],
    createdAt: s.created_at,
  }));
}

export function getBootstrapData(db, buyerId) {
  return {
    profiles: db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all().map(mapProfile),
    factories: getFactories(db),
    suppliers: getSuppliers(db),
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
    auditLogs: db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC').all().map((l) => ({
      id: l.id,
      actorId: l.actor_id,
      actorName: l.actor_name,
      action: l.action,
      entityType: l.entity_type,
      entityId: l.entity_id,
      details: l.details ?? undefined,
      createdAt: l.created_at,
    })),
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

export function getProfiles(db) {
  return db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all().map(mapProfile);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signupProfile(db, payload) {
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
    passwordHash: hashPassword(password),
    accountStatus: 'active',
    avatarUrl: payload.avatarUrl ?? null,
    createdAt: now,
  };

  db.prepare(`
    INSERT INTO profiles (id, email, full_name, role, company_name, phone, password_hash, account_status, avatar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.email,
    record.fullName,
    record.role,
    record.companyName,
    record.phone,
    record.passwordHash,
    record.accountStatus,
    record.avatarUrl,
    record.createdAt
  );

  return {
    status: 201,
    user: {
      id: record.id,
      email: record.email,
      fullName: record.fullName,
      role: record.role,
      companyName: record.companyName ?? undefined,
      phone: record.phone ?? undefined,
      accountStatus: record.accountStatus,
      avatarUrl: record.avatarUrl ?? undefined,
      createdAt: record.createdAt,
    },
  };
}

export function authenticateProfile(db, { email, password }) {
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
  if (row.password_hash) {
    if (!password || !verifyPassword(password, row.password_hash)) {
      return { error: 'Invalid email or password.', status: 401 };
    }
  }
  return { status: 200, user: mapProfile(row) };
}

export function updateProfileAdmin(db, profileId, updates = {}, actor = {}) {
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  if (!existing) return { error: 'User profile not found.', status: 404 };

  const allowedRoles = new Set(['factory', 'buyer', 'supplier', 'professional', 'admin']);
  const allowedStatuses = new Set(['active', 'suspended', 'pending']);

  const nextRole = updates.role !== undefined ? updates.role : existing.role;
  const nextStatus = updates.accountStatus !== undefined ? updates.accountStatus : existing.account_status;

  if (!allowedRoles.has(nextRole)) {
    return { error: 'Invalid role specified.', status: 400 };
  }
  if (!allowedStatuses.has(nextStatus)) {
    return { error: 'Invalid account status specified.', status: 400 };
  }

  const now = new Date().toISOString();
  const changes = [];
  if (nextRole !== existing.role) changes.push(`role: ${existing.role} -> ${nextRole}`);
  if (nextStatus !== existing.account_status) changes.push(`status: ${existing.account_status} -> ${nextStatus}`);

  let auditLog = null;
  if (changes.length > 0) {
    auditLog = {
      id: `log-${Date.now()}`,
      actorId: actor.id || 'user-admin-1',
      actorName: actor.fullName || 'Administrator',
      action: `User Account Updated (${existing.full_name})`,
      entityType: 'user',
      entityId: profileId,
      details: `${existing.email} updated (${changes.join(', ')}).`,
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare('UPDATE profiles SET role = ?, account_status = ? WHERE id = ?').run(nextRole, nextStatus, profileId);
    if (auditLog) {
      db.prepare(`
        INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(auditLog.id, auditLog.actorId, auditLog.actorName, auditLog.action, auditLog.entityType, auditLog.entityId, auditLog.details, auditLog.createdAt);
    }
  });

  const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  return { status: 200, profile: mapProfile(updated), auditLog };
}

export function upsertProfile(db, profile) {
  const existing = db.prepare('SELECT * FROM profiles WHERE lower(email) = lower(?)').get(profile.email);
  if (existing) {
    return mapProfile(existing);
  }
  const now = profile.createdAt || new Date().toISOString();
  const record = {
    id: profile.id || `user-${Date.now()}`,
    email: profile.email,
    fullName: profile.fullName || 'Registered User',
    role: profile.role || 'buyer',
    companyName: profile.companyName ?? null,
    phone: profile.phone ?? null,
    accountStatus: profile.accountStatus || 'active',
    avatarUrl: profile.avatarUrl ?? null,
    createdAt: now,
  };
  db.prepare(`
    INSERT INTO profiles (id, email, full_name, role, company_name, phone, account_status, avatar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.email,
    record.fullName,
    record.role,
    record.companyName,
    record.phone,
    record.accountStatus,
    record.avatarUrl,
    record.createdAt
  );
  return {
    ...record,
    companyName: record.companyName ?? undefined,
    phone: record.phone ?? undefined,
    avatarUrl: record.avatarUrl ?? undefined,
  };
}

export function createFactory(db, factory, actor = {}) {
  const now = new Date().toISOString();
  const record = {
    ...factory,
    id: factory.id || `fac-${Date.now()}`,
    createdAt: factory.createdAt || now,
    updatedAt: factory.updatedAt || now,
  };
  const log = {
    id: `log-${Date.now()}`,
    actorId: actor.id || record.ownerId || 'unknown',
    actorName: actor.fullName || 'Anonymous',
    action: 'Registered New Factory Profile',
    entityType: 'factory',
    entityId: record.id,
    details: `Factory "${record.name}" submitted in ${record.district}.`,
    createdAt: now,
  };

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO factories (
        id, owner_id, name, slug, tagline, description, address, district, industrial_area,
        manufacturing_types, year_established, total_workers, compliance_score, website,
        contact_email, contact_phone, verification_status, cover_image, logo_url, images,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.ownerId,
      record.name,
      record.slug,
      record.tagline || '',
      record.description || '',
      record.address || '',
      record.district || '',
      record.industrialArea ?? null,
      JSON.stringify(record.manufacturingTypes || []),
      record.yearEstablished,
      record.totalWorkers,
      record.complianceScore,
      record.website ?? null,
      record.contactEmail || '',
      record.contactPhone || '',
      record.verificationStatus || 'pending',
      record.coverImage || '',
      record.logoUrl ?? null,
      JSON.stringify(record.images || []),
      record.createdAt,
      record.updatedAt
    );
    insertFactoryChildren(db, record.id, record.capabilities, record.machinery, record.certifications);
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, action, entity_type, entity_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(log.id, log.actorId, log.actorName, log.action, log.entityType, log.entityId, log.details, log.createdAt);
  });

  return { factory: record, auditLog: log };
}

export function updateFactory(db, factory) {
  const now = new Date().toISOString();
  const updated = { ...factory, updatedAt: now };

  runInTransaction(db, () => {
    db.prepare(`
      UPDATE factories SET
        name = ?, slug = ?, tagline = ?, description = ?, address = ?, district = ?,
        industrial_area = ?, manufacturing_types = ?, year_established = ?, total_workers = ?,
        compliance_score = ?, website = ?, contact_email = ?, contact_phone = ?,
        verification_status = ?, cover_image = ?, logo_url = ?, images = ?, updated_at = ?
      WHERE id = ?
    `).run(
      updated.name,
      updated.slug,
      updated.tagline || '',
      updated.description || '',
      updated.address || '',
      updated.district || '',
      updated.industrialArea ?? null,
      JSON.stringify(updated.manufacturingTypes || []),
      updated.yearEstablished,
      updated.totalWorkers,
      updated.complianceScore,
      updated.website ?? null,
      updated.contactEmail || '',
      updated.contactPhone || '',
      updated.verificationStatus,
      updated.coverImage || '',
      updated.logoUrl ?? null,
      JSON.stringify(updated.images || []),
      updated.updatedAt,
      updated.id
    );

    db.prepare('DELETE FROM factory_capabilities WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM factory_machinery WHERE factory_id = ?').run(updated.id);
    db.prepare('DELETE FROM certifications WHERE factory_id = ?').run(updated.id);
    insertFactoryChildren(db, updated.id, updated.capabilities, updated.machinery, updated.certifications);
  });

  return updated;
}

export function updateFactoryVerification(db, factoryId, status, auditNote, actor = {}) {
  const target = db.prepare('SELECT id, name, owner_id FROM factories WHERE id = ?').get(factoryId);
  if (!target) return null;

  const now = new Date().toISOString();
  const log = {
    id: `log-${Date.now()}`,
    actorId: actor.id || 'user-admin-1',
    actorName: actor.fullName || 'Administrator',
    action: `Factory Verification Status Changed to: ${status.toUpperCase()}`,
    entityType: 'factory',
    entityId: factoryId,
    details: auditNote || `Status updated for ${target.name}.`,
    createdAt: now,
  };

  let notification = null;
  if (target.owner_id) {
    notification = {
      id: `notif-${Date.now()}`,
      userId: target.owner_id,
      title: `Factory Verification Update: ${status}`,
      message: `Your factory profile "${target.name}" has been marked as ${status}.${auditNote ? ` Note: ${auditNote}` : ''}`,
      notificationType: 'verification',
      linkUrl: '/dashboard/factory',
      createdAt: now,
    };
  }

  runInTransaction(db, () => {
    db.prepare('UPDATE factories SET verification_status = ?, updated_at = ? WHERE id = ?').run(status, now, factoryId);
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

  return { updatedAt: now, auditLog: log, notification };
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
    actorId: actor.id || 'user-admin-1',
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
    actorId: actor.id || 'user-admin-1',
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
    actorId: actor.id || 'user-admin-1',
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
