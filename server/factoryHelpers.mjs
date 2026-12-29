import crypto from 'node:crypto';
import { isStaffRole } from './rbac.mjs';

export const ALLOWED_FACTORY_STATUSES = new Set([
  'draft',
  'pending',
  'submitted',
  'under_review',
  'needs_correction',
  'verified',
  'rejected',
  'suspended',
]);

export const ADMIN_ONLY_STATUSES = new Set([
  'under_review',
  'needs_correction',
  'verified',
  'rejected',
  'pending',
  'suspended',
]);

function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function slugifyFactoryName(name) {
  return String(name || 'factory')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `factory-${Date.now()}`;
}

export function computeFactoryCompletion(f) {
  let score = 0;
  // 1. Basic Information (25)
  if (f.name && f.address && f.district) score += 10;
  if (f.description && f.description.trim().length >= 30) score += 8;
  if (f.contactEmail && f.contactPhone && f.totalWorkers > 0) score += 7;

  // 2. Production Capabilities (20)
  if (Array.isArray(f.capabilities) && f.capabilities.length > 0) score += 20;

  // 3. Compliance & Certifications (20)
  if (Array.isArray(f.certifications) && f.certifications.length > 0) score += 20;

  // 4. Machinery & Infrastructure (15)
  if (Array.isArray(f.machinery) && f.machinery.length > 0) score += 10;
  if (f.infrastructure && (f.infrastructure.floorAreaSqft || f.infrastructure.fireSafetySystem || f.infrastructure.etpFacility || f.infrastructure.generatorBackup)) {
    score += 5;
  }

  // 5. Gallery & Media (10)
  const hasGallery = (Array.isArray(f.gallery) && f.gallery.length > 0) || (Array.isArray(f.images) && f.images.length > 0);
  if (hasGallery || f.coverImage) score += 7;
  if (f.logoUrl) score += 3;

  // 6. Legal Documents (10)
  if (Array.isArray(f.documents) && f.documents.length > 0) score += 10;

  return Math.min(100, Math.round(score));
}

export function migrateFactoryTables(db) {
  const facTable = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='factories'").get();
  if (
    facTable &&
    (!facTable.sql.includes("'under_review'") ||
      !facTable.sql.includes('registration_number') ||
      !facTable.sql.includes("'suspended'"))
  ) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      const cols = db.prepare('PRAGMA table_info(factories)').all().map((c) => c.name);
      const copyCols = [
        'id', 'owner_id', 'name', 'slug', 'tagline', 'description', 'registration_number',
        'ownership_type', 'factory_type', 'address', 'division', 'district', 'upazila',
        'industrial_area', 'google_maps_url', 'manufacturing_types', 'year_established',
        'total_workers', 'building_area_sqft', 'authorized_person_name',
        'authorized_person_designation', 'compliance_score', 'completion_percentage',
        'website', 'contact_email', 'contact_phone', 'verification_status', 'admin_remarks',
        'cover_image', 'logo_url', 'intro_video_url', 'profile_pdf_url', 'brochure_url',
        'production_lines', 'working_shifts', 'export_countries', 'sample_development',
        'custom_manufacturing', 'images', 'created_at', 'updated_at',
      ].filter((c) => cols.includes(c));
      const colList = copyCols.join(', ');

      db.exec(`
        CREATE TABLE factories_v2 (
          id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL,
          name TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          tagline TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          registration_number TEXT,
          ownership_type TEXT,
          factory_type TEXT,
          address TEXT NOT NULL DEFAULT '',
          division TEXT,
          district TEXT NOT NULL DEFAULT '',
          upazila TEXT,
          industrial_area TEXT,
          google_maps_url TEXT,
          manufacturing_types TEXT NOT NULL DEFAULT '[]',
          year_established INTEGER NOT NULL,
          total_workers INTEGER NOT NULL,
          building_area_sqft INTEGER,
          authorized_person_name TEXT,
          authorized_person_designation TEXT,
          compliance_score INTEGER NOT NULL DEFAULT 0 CHECK (compliance_score BETWEEN 0 AND 100),
          completion_percentage INTEGER NOT NULL DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
          website TEXT,
          contact_email TEXT NOT NULL DEFAULT '',
          contact_phone TEXT NOT NULL DEFAULT '',
          verification_status TEXT NOT NULL DEFAULT 'draft' CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected', 'suspended')),
          admin_remarks TEXT,
          internal_notes TEXT,
          recommended_action TEXT,
          recommendation_note TEXT,
          recommended_by TEXT,
          recommended_at TEXT,
          cover_image TEXT NOT NULL DEFAULT '',
          logo_url TEXT,
          intro_video_url TEXT,
          profile_pdf_url TEXT,
          brochure_url TEXT,
          production_lines INTEGER,
          working_shifts INTEGER,
          export_countries TEXT NOT NULL DEFAULT '[]',
          sample_development INTEGER NOT NULL DEFAULT 0,
          custom_manufacturing INTEGER NOT NULL DEFAULT 0,
          images TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      db.exec(`INSERT INTO factories_v2 (${colList}) SELECT ${colList} FROM factories;`);
      db.exec('DROP TABLE factories');
      db.exec('ALTER TABLE factories_v2 RENAME TO factories');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  } else if (facTable) {
    const fCols = db.prepare('PRAGMA table_info(factories)').all().map((c) => c.name);
    for (const [col, def] of [
      ['internal_notes', 'TEXT'],
      ['recommended_action', 'TEXT'],
      ['recommendation_note', 'TEXT'],
      ['recommended_by', 'TEXT'],
      ['recommended_at', 'TEXT'],
    ]) {
      if (!fCols.includes(col)) db.exec(`ALTER TABLE factories ADD COLUMN ${col} ${def}`);
    }
  }

  // Upgrade profiles table to support super_admin, admin, moderator, permissions, and MFA
  const profTable = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='profiles'").get();
  if (profTable && !profTable.sql.includes("'super_admin'")) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      const pCols = db.prepare('PRAGMA table_info(profiles)').all().map((c) => c.name);
      const copyCols = [
        'id', 'email', 'full_name', 'role', 'company_name', 'phone',
        'password_hash', 'account_status', 'avatar_url', 'created_at',
      ].filter((c) => pCols.includes(c));
      const colList = copyCols.join(', ');
      db.exec(`
        CREATE TABLE profiles_v2 (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('factory', 'buyer', 'supplier', 'professional', 'moderator', 'admin', 'super_admin')),
          is_owner INTEGER NOT NULL DEFAULT 0,
          permissions TEXT NOT NULL DEFAULT '[]',
          company_name TEXT,
          phone TEXT,
          country TEXT,
          password_hash TEXT,
          account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'pending')),
          buyer_verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (buyer_verification_status IN ('pending', 'under_review', 'verified', 'rejected', 'suspended')),
          buyer_documents TEXT NOT NULL DEFAULT '[]',
          internal_notes TEXT,
          recommended_action TEXT,
          recommendation_note TEXT,
          recommended_by TEXT,
          recommended_at TEXT,
          avatar_url TEXT,
          last_login_at TEXT,
          mfa_enabled INTEGER NOT NULL DEFAULT 0,
          mfa_secret TEXT,
          mfa_backup_codes TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT
        );
      `);
      db.exec(`INSERT INTO profiles_v2 (${colList}) SELECT ${colList} FROM profiles;`);
      db.exec('DROP TABLE profiles');
      db.exec('ALTER TABLE profiles_v2 RENAME TO profiles');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  }

  // Upgrade suppliers table for under_review, suspended, notes, and recommendation fields
  const supTable = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='suppliers'").get();
  if (supTable && !supTable.sql.includes("'suspended'")) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      const sCols = db.prepare('PRAGMA table_info(suppliers)').all().map((c) => c.name);
      const copyCols = [
        'id', 'owner_id', 'company_name', 'category', 'description', 'address',
        'district', 'verification_status', 'contact_email', 'contact_phone',
        'logo_url', 'cover_image', 'created_at',
      ].filter((c) => sCols.includes(c));
      const colList = copyCols.join(', ');
      db.exec(`
        CREATE TABLE suppliers_v2 (
          id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL,
          company_name TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL DEFAULT '',
          district TEXT NOT NULL DEFAULT '',
          verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'under_review', 'verified', 'rejected', 'needs_correction', 'suspended')),
          admin_remarks TEXT,
          internal_notes TEXT,
          recommended_action TEXT,
          recommendation_note TEXT,
          recommended_by TEXT,
          recommended_at TEXT,
          contact_email TEXT NOT NULL DEFAULT '',
          contact_phone TEXT NOT NULL DEFAULT '',
          logo_url TEXT,
          cover_image TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT
        );
      `);
      db.exec(`INSERT INTO suppliers_v2 (${colList}) SELECT ${colList} FROM suppliers;`);
      db.exec('DROP TABLE suppliers');
      db.exec('ALTER TABLE suppliers_v2 RENAME TO suppliers');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  }

  // Upgrade audit_logs table for rich governance tracking
  const auditTable = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='audit_logs'").get();
  if (auditTable && (!auditTable.sql.includes('previous_value') || !auditTable.sql.includes("'security'"))) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      const aCols = db.prepare('PRAGMA table_info(audit_logs)').all().map((c) => c.name);
      const copyCols = [
        'id', 'actor_id', 'actor_name', 'action', 'entity_type', 'entity_id', 'details', 'created_at',
      ].filter((c) => aCols.includes(c));
      const colList = copyCols.join(', ');
      db.exec(`
        CREATE TABLE audit_logs_v2 (
          id TEXT PRIMARY KEY,
          actor_id TEXT NOT NULL,
          actor_email TEXT,
          actor_name TEXT NOT NULL,
          actor_role TEXT,
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL CHECK (entity_type IN ('factory', 'supplier', 'buyer', 'user', 'admin', 'rfq', 'job', 'certification', 'document', 'settings', 'security', 'registration')),
          entity_id TEXT NOT NULL,
          previous_value TEXT,
          updated_value TEXT,
          action_result TEXT NOT NULL DEFAULT 'success',
          details TEXT,
          ip_address TEXT,
          created_at TEXT NOT NULL
        );
      `);
      db.exec(`INSERT INTO audit_logs_v2 (${colList}) SELECT ${colList} FROM audit_logs;`);
      db.exec('DROP TABLE audit_logs');
      db.exec('ALTER TABLE audit_logs_v2 RENAME TO audit_logs');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  }

  const certTable = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='certifications'").get();
  if (certTable && !certTable.sql.includes("'under_review'")) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(`
        CREATE TABLE certifications_v2 (
          id TEXT PRIMARY KEY,
          factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
          certification_type TEXT NOT NULL,
          issuer TEXT NOT NULL,
          issue_date TEXT NOT NULL,
          expiry_date TEXT NOT NULL,
          verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected')),
          document_path TEXT
        );
      `);
      db.exec(`INSERT INTO certifications_v2 SELECT id, factory_id, certification_type, issuer, issue_date, expiry_date, verification_status, document_path FROM certifications;`);
      db.exec('DROP TABLE certifications');
      db.exec('ALTER TABLE certifications_v2 RENAME TO certifications');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  }

  // Ensure new columns on factory_machinery if table already exists
  const macTable = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='factory_machinery'").get();
  if (macTable) {
    const macCols = new Set(db.prepare('PRAGMA table_info(factory_machinery)').all().map((c) => c.name));
    const macAddCols = [
      ['category', 'TEXT'],
      ['brand', 'TEXT'],
      ['model', 'TEXT'],
      ['country_of_origin', 'TEXT'],
      ['installation_year', 'INTEGER'],
      ['photo_url', 'TEXT'],
      ['photo_file_id', 'TEXT'],
      ['description', 'TEXT'],
    ];
    for (const [col, colType] of macAddCols) {
      if (!macCols.has(col)) {
        db.exec(`ALTER TABLE factory_machinery ADD COLUMN ${col} ${colType}`);
      }
    }
  }
}

export function backfillFactoryTables(db) {
  // Backfill normalized factory_products from legacy factory_capabilities if empty
  const prodCount = db.prepare('SELECT COUNT(*) AS c FROM factory_products').get().c;
  if (prodCount === 0) {
    const legacyCaps = db.prepare('SELECT * FROM factory_capabilities').all();
    const ins = db.prepare(`
      INSERT INTO factory_products (
        id, factory_id, product_category, sector_type, monthly_capacity, capacity_unit,
        minimum_order_quantity, lead_time_days, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    for (const c of legacyCaps) {
      ins.run(c.id, c.factory_id, c.product_category, null, c.monthly_capacity, c.capacity_unit || 'pcs', c.minimum_order_quantity, c.lead_time_days, now);
    }
  }

  // Backfill normalized factory_certifications from legacy certifications if empty
  const certCount = db.prepare('SELECT COUNT(*) AS c FROM factory_certifications').get().c;
  if (certCount === 0) {
    const legacyCerts = db.prepare('SELECT * FROM certifications').all();
    const ins = db.prepare(`
      INSERT INTO factory_certifications (
        id, factory_id, certification_name, is_custom, issuer, issue_date, expiry_date,
        pdf_url, verification_status, created_at
      ) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    for (const cert of legacyCerts) {
      ins.run(
        cert.id,
        cert.factory_id,
        cert.certification_type,
        cert.issuer,
        cert.issue_date,
        cert.expiry_date,
        cert.document_path ?? null,
        cert.verification_status || 'pending',
        now
      );
    }
  }

  // Backfill factory_gallery from factories.images if empty
  const galleryCount = db.prepare('SELECT COUNT(*) AS c FROM factory_gallery').get().c;
  if (galleryCount === 0) {
    const facs = db.prepare('SELECT id, cover_image, images, created_at FROM factories').all();
    const ins = db.prepare(`
      INSERT INTO factory_gallery (
        id, factory_id, category, image_url, caption, is_featured, is_cover, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of facs) {
      const imgs = parseJson(f.images, []);
      imgs.forEach((url, idx) => {
        ins.run(
          `gal-${f.id}-${idx + 1}`,
          f.id,
          idx === 0 ? 'Production Floor' : 'Factory Exterior',
          url,
          `Facility View ${idx + 1}`,
          idx === 0 ? 1 : 0,
          url === f.cover_image ? 1 : 0,
          idx,
          f.created_at
        );
      });
    }
  }
}

export function checkDuplicateFactory(db, { name, registrationNumber, district, excludeId }) {
  const reg = (registrationNumber || '').trim();
  if (reg) {
    const regMatch = db
      .prepare('SELECT id, name, district, registration_number FROM factories WHERE lower(trim(registration_number)) = lower(?) AND id != ?')
      .get(reg, excludeId || '');
    if (regMatch) {
      return {
        isDuplicate: true,
        reason: `Registration number "${reg}" is already registered to "${regMatch.name}".`,
        existingFactory: regMatch,
      };
    }
  }

  const normName = (name || '').trim().toLowerCase();
  const normDistrict = (district || '').trim().toLowerCase();
  if (normName && normDistrict) {
    const nameMatch = db
      .prepare('SELECT id, name, district FROM factories WHERE lower(trim(name)) = ? AND lower(trim(district)) = ? AND id != ?')
      .get(normName, normDistrict, excludeId || '');
    if (nameMatch) {
      return {
        isDuplicate: true,
        reason: `A factory named "${nameMatch.name}" in ${nameMatch.district} already exists.`,
        existingFactory: nameMatch,
      };
    }
  }

  return { isDuplicate: false };
}

export function insertNormalizedFactoryChildren(db, factoryId, payload, { isAdmin = false, existingCertMap = new Map(), existingDocMap = new Map() } = {}) {
  const now = new Date().toISOString();
  const capabilities = payload.capabilities || [];
  const machinery = payload.machinery || [];
  const certifications = payload.certifications || [];
  const gallery = payload.gallery || [];
  const documents = payload.documents || [];
  const infra = payload.infrastructure;

  const insertProd = db.prepare(`
    INSERT INTO factory_products (
      id, factory_id, product_category, sector_type, monthly_capacity, capacity_unit,
      minimum_order_quantity, lead_time_days, production_lines, workers_assigned,
      machines_assigned, working_shifts, export_countries, sample_development,
      custom_manufacturing, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCap = db.prepare(`
    INSERT INTO factory_capabilities (
      id, factory_id, product_category, monthly_capacity, capacity_unit, minimum_order_quantity, lead_time_days
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of capabilities) {
    const capId = c.id || `cap-${crypto.randomUUID().slice(0, 8)}`;
    insertProd.run(
      capId,
      factoryId,
      c.productCategory,
      c.sectorType ?? null,
      Number(c.monthlyCapacity) || 0,
      c.capacityUnit || 'pcs',
      Number(c.minimumOrderQuantity) || 1,
      Number(c.leadTimeDays) || 1,
      c.productionLines ?? null,
      c.workersAssigned ?? null,
      c.machinesAssigned ?? null,
      c.workingShifts ?? null,
      JSON.stringify(c.exportCountries || []),
      c.sampleDevelopment ? 1 : 0,
      c.customManufacturing ? 1 : 0,
      now
    );
    insertCap.run(
      capId,
      factoryId,
      c.productCategory,
      Number(c.monthlyCapacity) || 0,
      c.capacityUnit || 'pcs',
      Number(c.minimumOrderQuantity) || 1,
      Number(c.leadTimeDays) || 1
    );
  }

  const insertMac = db.prepare(`
    INSERT INTO factory_machinery (
      id, factory_id, machine_type, category, brand, model, brand_model, quantity,
      country_of_origin, installation_year, operational_status, photo_url, photo_file_id,
      description, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const m of machinery) {
    const macId = m.id || `mac-${crypto.randomUUID().slice(0, 8)}`;
    const brandModel = m.brandModel || [m.brand, m.model].filter(Boolean).join(' ') || null;
    insertMac.run(
      macId,
      factoryId,
      m.machineType,
      m.category ?? null,
      m.brand ?? null,
      m.model ?? null,
      brandModel,
      Number(m.quantity) || 1,
      m.countryOfOrigin ?? null,
      m.installationYear ?? null,
      m.operationalStatus || 'Operational',
      m.photoUrl ?? null,
      m.photoFileId ?? null,
      m.description ?? null,
      m.notes ?? m.description ?? null
    );
  }

  const insertNormCert = db.prepare(`
    INSERT INTO factory_certifications (
      id, factory_id, certification_name, is_custom, certificate_number, issuer,
      issue_date, expiry_date, pdf_file_id, pdf_url, image_file_id, image_url,
      notes, verification_status, admin_remarks, verified_by, verified_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertLegacyCert = db.prepare(`
    INSERT INTO certifications (
      id, factory_id, certification_type, issuer, issue_date, expiry_date, verification_status, document_path
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const cert of certifications) {
    const certId = cert.id || `cert-${crypto.randomUUID().slice(0, 8)}`;
    const certName = cert.certificationName || cert.certificationType;
    const prev = existingCertMap.get(certId);

    // Never allow non-admin callers to self-verify certifications
    let status = 'pending';
    let adminRemarks = null;
    let verifiedBy = null;
    let verifiedAt = null;
    if (isAdmin) {
      status = ALLOWED_FACTORY_STATUSES.has(cert.verificationStatus) ? cert.verificationStatus : 'pending';
      adminRemarks = cert.adminRemarks ?? null;
      verifiedBy = cert.verifiedBy ?? null;
      verifiedAt = cert.verifiedAt ?? null;
    } else if (prev) {
      status = prev.verification_status;
      adminRemarks = prev.admin_remarks ?? null;
      verifiedBy = prev.verified_by ?? null;
      verifiedAt = prev.verified_at ?? null;
    }

    insertNormCert.run(
      certId,
      factoryId,
      certName,
      cert.isCustom ? 1 : 0,
      cert.certificateNumber ?? null,
      cert.issuer || '',
      cert.issueDate || '',
      cert.expiryDate || '',
      cert.pdfFileId ?? null,
      cert.pdfUrl ?? cert.documentPath ?? null,
      cert.imageFileId ?? null,
      cert.imageUrl ?? null,
      cert.notes ?? null,
      status,
      adminRemarks,
      verifiedBy,
      verifiedAt,
      now
    );
    insertLegacyCert.run(
      certId,
      factoryId,
      certName,
      cert.issuer || '',
      cert.issueDate || '',
      cert.expiryDate || '',
      status,
      cert.pdfUrl ?? cert.documentPath ?? null
    );
  }

  if (infra) {
    db.prepare(`
      INSERT INTO factory_infrastructure (
        factory_id, floor_area_sqft, warehouse_facilities, warehouse_details,
        generator_backup, generator_capacity, fire_safety_system, fire_safety_details,
        etp_facility, etp_capacity, waste_management, waste_details,
        medical_facilities, canteen_facilities, worker_safety_facilities, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      factoryId,
      infra.floorAreaSqft ?? null,
      infra.warehouseFacilities ? 1 : 0,
      infra.warehouseDetails ?? null,
      infra.generatorBackup ? 1 : 0,
      infra.generatorCapacity ?? null,
      infra.fireSafetySystem ? 1 : 0,
      infra.fireSafetyDetails ?? null,
      infra.etpFacility ? 1 : 0,
      infra.etpCapacity ?? null,
      infra.wasteManagement ? 1 : 0,
      infra.wasteDetails ?? null,
      infra.medicalFacilities ? 1 : 0,
      infra.canteenFacilities ? 1 : 0,
      infra.workerSafetyFacilities ?? null,
      now
    );
  }

  const insertGal = db.prepare(`
    INSERT INTO factory_gallery (
      id, factory_id, category, file_id, image_url, caption,
      is_featured, is_cover, sort_order, width, height, size_bytes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  gallery.forEach((g, idx) => {
    insertGal.run(
      g.id || `gal-${crypto.randomUUID().slice(0, 8)}`,
      factoryId,
      g.category || 'Other Photos',
      g.fileId ?? null,
      g.imageUrl,
      g.caption ?? null,
      g.isFeatured ? 1 : 0,
      g.isCover ? 1 : 0,
      typeof g.sortOrder === 'number' ? g.sortOrder : idx,
      g.width ?? null,
      g.height ?? null,
      g.sizeBytes ?? null,
      g.createdAt || now
    );
  });

  const insertDoc = db.prepare(`
    INSERT INTO factory_documents (
      id, factory_id, document_type, title, file_id, file_name, mime_type,
      size_bytes, is_private, verification_status, admin_remarks, uploaded_by,
      verified_by, verified_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const d of documents) {
    const docId = d.id || `doc-${crypto.randomUUID().slice(0, 8)}`;
    const prev = existingDocMap.get(docId);
    let docStatus = 'pending';
    let docRemarks = null;
    let docVerifiedBy = null;
    let docVerifiedAt = null;
    if (isAdmin) {
      docStatus = ALLOWED_FACTORY_STATUSES.has(d.verificationStatus) ? d.verificationStatus : 'pending';
      docRemarks = d.adminRemarks ?? null;
      docVerifiedBy = d.verifiedBy ?? null;
      docVerifiedAt = d.verifiedAt ?? null;
    } else if (prev) {
      docStatus = prev.verification_status;
      docRemarks = prev.admin_remarks ?? null;
      docVerifiedBy = prev.verified_by ?? null;
      docVerifiedAt = prev.verified_at ?? null;
    }

    insertDoc.run(
      docId,
      factoryId,
      d.documentType,
      d.title || d.documentType,
      d.fileId,
      d.fileName,
      d.mimeType || 'application/pdf',
      Number(d.sizeBytes) || 0,
      d.isPrivate === false ? 0 : 1,
      docStatus,
      docRemarks,
      d.uploadedBy ?? payload.ownerId ?? null,
      docVerifiedBy,
      docVerifiedAt,
      d.createdAt || now
    );
  }
}

export function getNormalizedFactories(db, actor = null) {
  const rows = db.prepare('SELECT * FROM factories ORDER BY created_at DESC').all();
  const prods = db.prepare('SELECT * FROM factory_products').all();
  const macs = db.prepare('SELECT * FROM factory_machinery').all();
  const certs = db.prepare('SELECT * FROM factory_certifications').all();
  const infras = db.prepare('SELECT * FROM factory_infrastructure').all();
  const galleries = db.prepare('SELECT * FROM factory_gallery ORDER BY sort_order ASC, created_at ASC').all();
  const docs = db.prepare('SELECT * FROM factory_documents ORDER BY created_at DESC').all();
  const logs = db.prepare('SELECT * FROM factory_verification_logs ORDER BY created_at DESC').all();

  const prodsByFac = new Map();
  for (const c of prods) {
    if (!prodsByFac.has(c.factory_id)) prodsByFac.set(c.factory_id, []);
    prodsByFac.get(c.factory_id).push({
      id: c.id,
      factoryId: c.factory_id,
      productCategory: c.product_category,
      sectorType: c.sector_type ?? undefined,
      monthlyCapacity: c.monthly_capacity,
      capacityUnit: c.capacity_unit,
      minimumOrderQuantity: c.minimum_order_quantity,
      leadTimeDays: c.lead_time_days,
      productionLines: c.production_lines ?? undefined,
      workersAssigned: c.workers_assigned ?? undefined,
      machinesAssigned: c.machines_assigned ?? undefined,
      workingShifts: c.working_shifts ?? undefined,
      exportCountries: parseJson(c.export_countries, []),
      sampleDevelopment: Boolean(c.sample_development),
      customManufacturing: Boolean(c.custom_manufacturing),
    });
  }

  const macsByFac = new Map();
  for (const m of macs) {
    if (!macsByFac.has(m.factory_id)) macsByFac.set(m.factory_id, []);
    macsByFac.get(m.factory_id).push({
      id: m.id,
      factoryId: m.factory_id,
      machineType: m.machine_type,
      category: m.category ?? undefined,
      brand: m.brand ?? undefined,
      model: m.model ?? undefined,
      brandModel: m.brand_model ?? undefined,
      quantity: m.quantity,
      countryOfOrigin: m.country_of_origin ?? undefined,
      installationYear: m.installation_year ?? undefined,
      operationalStatus: m.operational_status,
      photoUrl: m.photo_url ?? undefined,
      photoFileId: m.photo_file_id ?? undefined,
      description: m.description ?? undefined,
      notes: m.notes ?? undefined,
    });
  }

  const certsByFac = new Map();
  for (const c of certs) {
    if (!certsByFac.has(c.factory_id)) certsByFac.set(c.factory_id, []);
    certsByFac.get(c.factory_id).push({
      id: c.id,
      factoryId: c.factory_id,
      certificationType: c.certification_name,
      certificationName: c.certification_name,
      isCustom: Boolean(c.is_custom),
      certificateNumber: c.certificate_number ?? undefined,
      issuer: c.issuer,
      issueDate: c.issue_date,
      expiryDate: c.expiry_date,
      verificationStatus: c.verification_status,
      documentPath: c.pdf_url ?? undefined,
      pdfFileId: c.pdf_file_id ?? undefined,
      pdfUrl: c.pdf_url ?? undefined,
      imageFileId: c.image_file_id ?? undefined,
      imageUrl: c.image_url ?? undefined,
      notes: c.notes ?? undefined,
      adminRemarks: c.admin_remarks ?? undefined,
      verifiedBy: c.verified_by ?? undefined,
      verifiedAt: c.verified_at ?? undefined,
    });
  }

  const infraByFac = new Map();
  for (const inf of infras) {
    infraByFac.set(inf.factory_id, {
      factoryId: inf.factory_id,
      floorAreaSqft: inf.floor_area_sqft ?? undefined,
      warehouseFacilities: Boolean(inf.warehouse_facilities),
      warehouseDetails: inf.warehouse_details ?? undefined,
      generatorBackup: Boolean(inf.generator_backup),
      generatorCapacity: inf.generator_capacity ?? undefined,
      fireSafetySystem: Boolean(inf.fire_safety_system),
      fireSafetyDetails: inf.fire_safety_details ?? undefined,
      etpFacility: Boolean(inf.etp_facility),
      etpCapacity: inf.etp_capacity ?? undefined,
      wasteManagement: Boolean(inf.waste_management),
      wasteDetails: inf.waste_details ?? undefined,
      medicalFacilities: Boolean(inf.medical_facilities),
      canteenFacilities: Boolean(inf.canteen_facilities),
      workerSafetyFacilities: inf.worker_safety_facilities ?? undefined,
    });
  }

  const galleryByFac = new Map();
  for (const g of galleries) {
    if (!galleryByFac.has(g.factory_id)) galleryByFac.set(g.factory_id, []);
    galleryByFac.get(g.factory_id).push({
      id: g.id,
      factoryId: g.factory_id,
      category: g.category,
      fileId: g.file_id ?? undefined,
      imageUrl: g.image_url,
      caption: g.caption ?? undefined,
      isFeatured: Boolean(g.is_featured),
      isCover: Boolean(g.is_cover),
      sortOrder: g.sort_order,
      width: g.width ?? undefined,
      height: g.height ?? undefined,
      sizeBytes: g.size_bytes ?? undefined,
      createdAt: g.created_at,
    });
  }

  const docsByFac = new Map();
  for (const d of docs) {
    if (!docsByFac.has(d.factory_id)) docsByFac.set(d.factory_id, []);
    docsByFac.get(d.factory_id).push({
      id: d.id,
      factoryId: d.factory_id,
      documentType: d.document_type,
      title: d.title,
      fileId: d.file_id,
      fileName: d.file_name,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      isPrivate: Boolean(d.is_private),
      verificationStatus: d.verification_status,
      adminRemarks: d.admin_remarks ?? undefined,
      uploadedBy: d.uploaded_by ?? undefined,
      verifiedBy: d.verified_by ?? undefined,
      verifiedAt: d.verified_at ?? undefined,
      createdAt: d.created_at,
    });
  }

  const logsByFac = new Map();
  for (const l of logs) {
    if (!logsByFac.has(l.factory_id)) logsByFac.set(l.factory_id, []);
    logsByFac.get(l.factory_id).push({
      id: l.id,
      factoryId: l.factory_id,
      actorId: l.actor_id,
      actorName: l.actor_name,
      action: l.action,
      previousStatus: l.previous_status ?? undefined,
      newStatus: l.new_status ?? undefined,
      targetType: l.target_type,
      targetId: l.target_id,
      remarks: l.remarks ?? undefined,
      createdAt: l.created_at,
    });
  }

  const isStaff = isStaffRole(actor?.role);
  const result = [];

  for (const row of rows) {
    const isOwner = Boolean(actor?.id && row.owner_id === actor.id);
    const canViewPrivate = isStaff || isOwner;

    // Buyers / public cannot view drafts, rejected, or suspended profiles
    if (
      !canViewPrivate &&
      (row.verification_status === 'draft' ||
        row.verification_status === 'rejected' ||
        row.verification_status === 'suspended')
    ) {
      continue;
    }

    const capabilities = prodsByFac.get(row.id) || [];
    const machinery = macsByFac.get(row.id) || [];
    const rawCerts = certsByFac.get(row.id) || [];
    const gallery = galleryByFac.get(row.id) || [];
    const coverFromGallery = gallery.find((g) => g.isCover)?.imageUrl;
    const galleryUrls = gallery.map((g) => g.imageUrl);
    const images = galleryUrls.length > 0 ? galleryUrls : parseJson(row.images, []);

    const certifications = canViewPrivate
      ? rawCerts
      : rawCerts
          .filter((c) => c.verificationStatus === 'verified')
          .map((c) => ({
            ...c,
            pdfFileId: undefined,
            pdfUrl: undefined,
            documentPath: undefined,
            adminRemarks: undefined,
          }));

    result.push({
      id: row.id,
      ownerId: row.owner_id,
      name: row.name,
      slug: row.slug,
      tagline: row.tagline,
      description: row.description,
      registrationNumber: canViewPrivate ? (row.registration_number ?? undefined) : undefined,
      ownershipType: row.ownership_type ?? undefined,
      factoryType: row.factory_type ?? undefined,
      address: row.address,
      division: row.division ?? undefined,
      district: row.district,
      upazila: row.upazila ?? undefined,
      industrialArea: row.industrial_area ?? undefined,
      googleMapsUrl: row.google_maps_url ?? undefined,
      manufacturingTypes: parseJson(row.manufacturing_types, []),
      yearEstablished: row.year_established,
      totalWorkers: row.total_workers,
      buildingAreaSqft: row.building_area_sqft ?? undefined,
      authorizedPersonName: canViewPrivate ? (row.authorized_person_name ?? undefined) : undefined,
      authorizedPersonDesignation: canViewPrivate ? (row.authorized_person_designation ?? undefined) : undefined,
      complianceScore: row.compliance_score,
      completionPercentage: row.completion_percentage || computeFactoryCompletion({
        name: row.name,
        address: row.address,
        district: row.district,
        description: row.description,
        contactEmail: row.contact_email,
        contactPhone: row.contact_phone,
        totalWorkers: row.total_workers,
        capabilities,
        certifications: rawCerts,
        machinery,
        infrastructure: infraByFac.get(row.id),
        gallery,
        images,
        coverImage: coverFromGallery || row.cover_image,
        logoUrl: row.logo_url,
        documents: docsByFac.get(row.id) || [],
      }),
      website: row.website ?? undefined,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      verificationStatus: row.verification_status,
      adminRemarks: canViewPrivate ? (row.admin_remarks ?? undefined) : undefined,
      internalNotes: isStaff ? (row.internal_notes ?? undefined) : undefined,
      recommendedAction: isStaff ? (row.recommended_action ?? undefined) : undefined,
      recommendationNote: isStaff ? (row.recommendation_note ?? undefined) : undefined,
      recommendedBy: isStaff ? (row.recommended_by ?? undefined) : undefined,
      recommendedAt: isStaff ? (row.recommended_at ?? undefined) : undefined,
      coverImage: coverFromGallery || row.cover_image,
      logoUrl: row.logo_url ?? undefined,
      introVideoUrl: row.intro_video_url ?? undefined,
      profilePdfUrl: row.profile_pdf_url ?? undefined,
      brochureUrl: row.brochure_url ?? undefined,
      productionLines: row.production_lines ?? undefined,
      workingShifts: row.working_shifts ?? undefined,
      exportCountries: parseJson(row.export_countries, []),
      sampleDevelopment: Boolean(row.sample_development),
      customManufacturing: Boolean(row.custom_manufacturing),
      images,
      capabilities,
      machinery,
      certifications,
      infrastructure: infraByFac.get(row.id),
      gallery,
      documents: canViewPrivate ? (docsByFac.get(row.id) || []) : [],
      verificationLogs: canViewPrivate ? (logsByFac.get(row.id) || []) : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  return result;
}
