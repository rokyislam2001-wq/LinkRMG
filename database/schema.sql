-- LinkRMG SQLite Normalized Database Schema
-- Automatically initialized and migrated by server/db.mjs into database/linkrmg.db

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS profiles (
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

CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS factories (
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

CREATE TABLE IF NOT EXISTS factory_products (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    product_category TEXT NOT NULL,
    sector_type TEXT,
    monthly_capacity INTEGER NOT NULL,
    capacity_unit TEXT NOT NULL DEFAULT 'pcs',
    minimum_order_quantity INTEGER NOT NULL,
    lead_time_days INTEGER NOT NULL,
    production_lines INTEGER,
    workers_assigned INTEGER,
    machines_assigned INTEGER,
    working_shifts INTEGER,
    export_countries TEXT NOT NULL DEFAULT '[]',
    sample_development INTEGER NOT NULL DEFAULT 0,
    custom_manufacturing INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT ''
);

-- Legacy compatibility mirror table
CREATE TABLE IF NOT EXISTS factory_capabilities (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    product_category TEXT NOT NULL,
    monthly_capacity INTEGER NOT NULL,
    capacity_unit TEXT NOT NULL DEFAULT 'pcs',
    minimum_order_quantity INTEGER NOT NULL,
    lead_time_days INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS factory_machinery (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    machine_type TEXT NOT NULL,
    category TEXT,
    brand TEXT,
    model TEXT,
    brand_model TEXT,
    quantity INTEGER NOT NULL,
    country_of_origin TEXT,
    installation_year INTEGER,
    operational_status TEXT NOT NULL DEFAULT 'Operational' CHECK (operational_status IN ('Operational', 'Maintenance', 'Standby')),
    photo_url TEXT,
    photo_file_id TEXT,
    description TEXT,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS factory_certifications (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    certification_name TEXT NOT NULL,
    is_custom INTEGER NOT NULL DEFAULT 0,
    certificate_number TEXT,
    issuer TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    pdf_file_id TEXT,
    pdf_url TEXT,
    image_file_id TEXT,
    image_url TEXT,
    notes TEXT,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected')),
    admin_remarks TEXT,
    verified_by TEXT,
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT ''
);

-- Legacy compatibility mirror table
CREATE TABLE IF NOT EXISTS certifications (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    certification_type TEXT NOT NULL,
    issuer TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected')),
    document_path TEXT
);

CREATE TABLE IF NOT EXISTS factory_infrastructure (
    factory_id TEXT PRIMARY KEY REFERENCES factories(id) ON DELETE CASCADE,
    floor_area_sqft INTEGER,
    warehouse_facilities INTEGER NOT NULL DEFAULT 0,
    warehouse_details TEXT,
    generator_backup INTEGER NOT NULL DEFAULT 0,
    generator_capacity TEXT,
    fire_safety_system INTEGER NOT NULL DEFAULT 0,
    fire_safety_details TEXT,
    etp_facility INTEGER NOT NULL DEFAULT 0,
    etp_capacity TEXT,
    waste_management INTEGER NOT NULL DEFAULT 0,
    waste_details TEXT,
    medical_facilities INTEGER NOT NULL DEFAULT 0,
    canteen_facilities INTEGER NOT NULL DEFAULT 0,
    worker_safety_facilities TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS factory_gallery (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    file_id TEXT,
    image_url TEXT NOT NULL,
    caption TEXT,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_cover INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    width INTEGER,
    height INTEGER,
    size_bytes INTEGER,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS factory_documents (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    title TEXT NOT NULL,
    file_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    is_private INTEGER NOT NULL DEFAULT 1,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('draft', 'pending', 'submitted', 'under_review', 'needs_correction', 'verified', 'rejected')),
    admin_remarks TEXT,
    uploaded_by TEXT,
    verified_by TEXT,
    verified_at TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS factory_verification_logs (
    id TEXT PRIMARY KEY,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT,
    target_type TEXT NOT NULL CHECK (target_type IN ('factory', 'certification', 'document')),
    target_id TEXT NOT NULL,
    remarks TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uploaded_files (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    factory_id TEXT,
    purpose TEXT NOT NULL,
    is_private INTEGER NOT NULL DEFAULT 0,
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    sha256 TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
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

CREATE TABLE IF NOT EXISTS entity_documents (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('factory', 'supplier', 'buyer')),
    entity_id TEXT NOT NULL,
    document_type TEXT NOT NULL,
    title TEXT NOT NULL,
    file_id TEXT,
    file_name TEXT NOT NULL,
    file_url TEXT,
    mime_type TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    expiry_date TEXT,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'under_review', 'needs_correction', 'verified', 'rejected')),
    admin_remarks TEXT,
    internal_notes TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS supplier_products (
    id TEXT PRIMARY KEY,
    supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    minimum_order_quantity INTEGER NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'pcs',
    lead_time TEXT NOT NULL DEFAULT '',
    image_url TEXT
);

CREATE TABLE IF NOT EXISTS buyer_requests (
    id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL,
    buyer_name TEXT NOT NULL,
    buyer_company TEXT NOT NULL,
    product_type TEXT NOT NULL,
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit TEXT NOT NULL DEFAULT 'pcs',
    target_price REAL,
    currency TEXT NOT NULL DEFAULT 'USD',
    delivery_date TEXT NOT NULL,
    destination_market TEXT NOT NULL,
    required_capabilities TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'awarded', 'closed')),
    attachment_url TEXT,
    quotation_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quotations (
    id TEXT PRIMARY KEY,
    buyer_request_id TEXT NOT NULL REFERENCES buyer_requests(id) ON DELETE CASCADE,
    factory_id TEXT NOT NULL,
    factory_name TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    quoted_price REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    lead_time_days INTEGER NOT NULL,
    validity_date TEXT NOT NULL,
    terms TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'accepted', 'declined', 'negotiating')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_email TEXT NOT NULL,
    sender_company TEXT,
    recipient_id TEXT NOT NULL,
    factory_id TEXT,
    factory_name TEXT,
    supplier_id TEXT,
    supplier_name TEXT,
    buyer_request_id TEXT,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'responded', 'in_discussion', 'closed')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_factories (
    buyer_id TEXT NOT NULL,
    factory_id TEXT NOT NULL REFERENCES factories(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (buyer_id, factory_id)
);

CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    employer_id TEXT NOT NULL,
    company_name TEXT NOT NULL,
    company_logo TEXT,
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    location TEXT NOT NULL,
    employment_type TEXT NOT NULL DEFAULT 'Full-time',
    experience_required TEXT NOT NULL,
    salary_min REAL,
    salary_max REAL,
    currency TEXT NOT NULL DEFAULT 'BDT',
    deadline TEXT NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS job_applications (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    job_title TEXT NOT NULL,
    company_name TEXT NOT NULL,
    applicant_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    applicant_phone TEXT NOT NULL,
    resume_url TEXT,
    resume_file_name TEXT,
    cover_letter TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewing', 'shortlisted', 'rejected')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL CHECK (notification_type IN ('inquiry', 'rfq', 'quotation', 'verification', 'job', 'system')),
    read_at TEXT,
    link_url TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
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

CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    updated_by TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS industry_insights (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    source TEXT NOT NULL,
    published_at TEXT NOT NULL,
    read_time TEXT NOT NULL,
    image_url TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_factories_district ON factories(district);
CREATE INDEX IF NOT EXISTS idx_factories_owner ON factories(owner_id);
CREATE INDEX IF NOT EXISTS idx_factories_verification ON factories(verification_status);
CREATE INDEX IF NOT EXISTS idx_factories_reg_no ON factories(registration_number);
CREATE INDEX IF NOT EXISTS idx_factory_products_factory ON factory_products(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_capabilities_factory ON factory_capabilities(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_machinery_factory ON factory_machinery(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_certifications_factory ON factory_certifications(factory_id);
CREATE INDEX IF NOT EXISTS idx_certifications_factory ON certifications(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_gallery_factory ON factory_gallery(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_documents_factory ON factory_documents(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_verification_logs_factory ON factory_verification_logs(factory_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_category ON suppliers(category);
CREATE INDEX IF NOT EXISTS idx_supplier_products_supplier ON supplier_products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_buyer_requests_status ON buyer_requests(status);
CREATE INDEX IF NOT EXISTS idx_quotations_rfq ON quotations(buyer_request_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_recipient ON inquiries(recipient_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_sender ON inquiries(sender_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_job_applications_job ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
