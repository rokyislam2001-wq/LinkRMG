export type UserRole =
  | 'factory'
  | 'buyer'
  | 'supplier'
  | 'professional'
  | 'moderator'
  | 'admin'
  | 'super_admin';

export type StaffRole = 'super_admin' | 'admin' | 'moderator';

export type AdminPermission =
  | 'users.view'
  | 'users.edit'
  | 'users.suspend'
  | 'users.delete'
  | 'factories.view'
  | 'factories.approve'
  | 'factories.reject'
  | 'factories.edit'
  | 'factories.delete'
  | 'suppliers.view'
  | 'suppliers.approve'
  | 'suppliers.edit'
  | 'suppliers.delete'
  | 'buyers.view'
  | 'buyers.approve'
  | 'buyers.edit'
  | 'documents.review'
  | 'reports.view'
  | 'reports.export'
  | 'content.manage'
  | 'admins.manage'
  | 'settings.manage'
  | 'security.manage'
  | 'audit_logs.view';

export type VerificationStatus =
  | 'draft'
  | 'pending'
  | 'submitted'
  | 'under_review'
  | 'needs_correction'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type AccountStatus = 'active' | 'suspended' | 'pending';

export interface EntityDocument {
  id: string;
  entityType: 'supplier' | 'buyer' | 'factory';
  entityId: string;
  documentType: string;
  title: string;
  fileId?: string;
  fileName: string;
  fileUrl?: string;
  mimeType?: string;
  sizeBytes?: number;
  expiryDate?: string;
  verificationStatus: VerificationStatus;
  adminRemarks?: string;
  internalNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isOwner?: boolean;
  permissions?: AdminPermission[];
  companyName?: string;
  phone?: string;
  country?: string;
  accountStatus: AccountStatus;
  buyerVerificationStatus?: VerificationStatus;
  buyerDocuments?: EntityDocument[];
  internalNotes?: string;
  recommendedAction?: 'approve' | 'reject' | null;
  recommendationNote?: string;
  recommendedBy?: string;
  recommendedAt?: string;
  avatarUrl?: string;
  lastLoginAt?: string;
  mfaEnabled?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type ManufacturingType = 
  | 'Knitwear'
  | 'Woven'
  | 'Sweater'
  | 'Denim'
  | 'Outerwear'
  | 'Sportswear'
  | 'Activewear'
  | 'Lingerie & Undergarments'
  | 'Workwear & Uniforms'
  | 'Children & Babywear'
  | 'Home Textile';

export type ProductionSector =
  | 'Knit'
  | 'Woven'
  | 'Sweater'
  | 'Denim'
  | 'Textile'
  | 'Dyeing'
  | 'Printing'
  | 'Embroidery';

export interface FactoryCapability {
  id: string;
  factoryId: string;
  productCategory: string;
  sectorType?: ProductionSector | string;
  monthlyCapacity: number;
  capacityUnit: string; // e.g., 'pcs', 'dozens', 'kg', 'yards'
  minimumOrderQuantity: number;
  leadTimeDays: number;
  productionLines?: number;
  workersAssigned?: number;
  machinesAssigned?: number;
  workingShifts?: number;
  exportCountries?: string[];
  sampleDevelopment?: boolean;
  customManufacturing?: boolean;
}

export interface FactoryMachinery {
  id: string;
  factoryId: string;
  machineType: string;
  category?: string;
  brand?: string;
  model?: string;
  brandModel?: string;
  quantity: number;
  countryOfOrigin?: string;
  installationYear?: number;
  operationalStatus: 'Operational' | 'Maintenance' | 'Standby';
  photoUrl?: string;
  photoFileId?: string;
  description?: string;
  notes?: string;
}

export interface Certification {
  id: string;
  factoryId: string;
  certificationType:
    | 'BSCI'
    | 'SEDEX / SMETA'
    | 'SEDEX SMETA'
    | 'WRAP'
    | 'OEKO-TEX Standard 100'
    | 'OEKO-TEX'
    | 'GOTS'
    | 'ISO 9001'
    | 'ISO 14001'
    | 'ISO 45001'
    | 'SA8000'
    | 'GRS'
    | 'RCS'
    | 'Accord / RSC Safety'
    | 'LEED Certified'
    | 'HIGG Index'
    | (string & {});
  certificationName?: string;
  isCustom?: boolean;
  certificateNumber?: string;
  issuer: string;
  issueDate: string;
  expiryDate: string;
  verificationStatus: VerificationStatus;
  documentPath?: string;
  pdfFileId?: string;
  pdfUrl?: string;
  imageFileId?: string;
  imageUrl?: string;
  notes?: string;
  adminRemarks?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export type GalleryCategory =
  | 'Factory Exterior'
  | 'Production Floor'
  | 'Sewing Section'
  | 'Cutting Section'
  | 'Finishing Section'
  | 'Quality Control'
  | 'Warehouse'
  | 'Machinery'
  | 'Office & Administration'
  | 'Worker Facilities'
  | 'Fire Safety'
  | 'Other Photos';

export interface FactoryGalleryItem {
  id: string;
  factoryId: string;
  category: GalleryCategory;
  fileId?: string;
  imageUrl: string;
  caption?: string;
  isFeatured: boolean;
  isCover: boolean;
  sortOrder: number;
  width?: number;
  height?: number;
  sizeBytes?: number;
  createdAt?: string;
}

export type DocumentType =
  | 'Trade License'
  | 'Factory Registration Certificate'
  | 'Export Registration Certificate (ERC)'
  | 'Import Registration Certificate (IRC)'
  | 'Fire License'
  | 'Environmental Clearance Certificate'
  | 'Building Approval / Occupancy Documents'
  | 'Other Compliance Documents';

export interface FactoryDocument {
  id: string;
  factoryId: string;
  documentType: DocumentType;
  title: string;
  fileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isPrivate: boolean;
  verificationStatus: VerificationStatus;
  adminRemarks?: string;
  uploadedBy?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface FactoryInfrastructure {
  factoryId: string;
  floorAreaSqft?: number;
  warehouseFacilities: boolean;
  warehouseDetails?: string;
  generatorBackup: boolean;
  generatorCapacity?: string;
  fireSafetySystem: boolean;
  fireSafetyDetails?: string;
  etpFacility: boolean;
  etpCapacity?: string;
  wasteManagement: boolean;
  wasteDetails?: string;
  medicalFacilities: boolean;
  canteenFacilities: boolean;
  workerSafetyFacilities?: string;
}

export interface FactoryVerificationLog {
  id: string;
  factoryId: string;
  actorId: string;
  actorName: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  targetType: 'factory' | 'certification' | 'document';
  targetId: string;
  remarks?: string;
  createdAt: string;
}

export interface Factory {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  registrationNumber?: string;
  ownershipType?: string;
  factoryType?: string;
  address: string;
  division?: string;
  district: string; // Dhaka, Gazipur, Narayanganj, Chattogram, Mymensingh, etc.
  upazila?: string;
  industrialArea?: string; // Ashulia, Mirpur, Konabari, Kanchpur, CEPZ, DEPZ, etc.
  googleMapsUrl?: string;
  manufacturingTypes: ManufacturingType[];
  yearEstablished: number;
  totalWorkers: number;
  buildingAreaSqft?: number;
  authorizedPersonName?: string;
  authorizedPersonDesignation?: string;
  complianceScore: number; // 0 - 100
  completionPercentage?: number;
  website?: string;
  contactEmail: string;
  contactPhone: string;
  verificationStatus: VerificationStatus;
  adminRemarks?: string;
  internalNotes?: string;
  recommendedAction?: 'approve' | 'reject' | null;
  recommendationNote?: string;
  recommendedBy?: string;
  recommendedAt?: string;
  coverImage: string;
  logoUrl?: string;
  introVideoUrl?: string;
  profilePdfUrl?: string;
  brochureUrl?: string;
  productionLines?: number;
  workingShifts?: number;
  exportCountries?: string[];
  sampleDevelopment?: boolean;
  customManufacturing?: boolean;
  images?: string[];
  capabilities: FactoryCapability[];
  machinery: FactoryMachinery[];
  certifications: Certification[];
  infrastructure?: FactoryInfrastructure;
  gallery?: FactoryGalleryItem[];
  documents?: FactoryDocument[];
  verificationLogs?: FactoryVerificationLog[];
  createdAt: string;
  updatedAt: string;
}

export type SupplierCategory = 
  | 'Fabric & Yarn'
  | 'Buttons & Zippers (Accessories)'
  | 'Packaging Materials'
  | 'Sewing & Industrial Machinery'
  | 'Dyeing, Washing & Printing'
  | 'Testing Laboratories'
  | 'Compliance & Consulting Services';

export interface SupplierProduct {
  id: string;
  supplierId: string;
  productName: string;
  category: SupplierCategory;
  description: string;
  minimumOrderQuantity: number;
  unit: string;
  leadTime: string;
  imageUrl?: string;
}

export interface Supplier {
  id: string;
  ownerId: string;
  companyName: string;
  category: SupplierCategory;
  description: string;
  address: string;
  district: string;
  verificationStatus: VerificationStatus;
  adminRemarks?: string;
  internalNotes?: string;
  recommendedAction?: 'approve' | 'reject' | null;
  recommendationNote?: string;
  recommendedBy?: string;
  recommendedAt?: string;
  contactEmail: string;
  contactPhone: string;
  logoUrl?: string;
  coverImage?: string;
  products: SupplierProduct[];
  documents?: EntityDocument[];
  createdAt: string;
  updatedAt?: string;
}

export type RfqStatus = 'open' | 'under_review' | 'awarded' | 'closed';

export interface BuyerRequest {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerCompany: string;
  productType: ManufacturingType | string;
  description: string;
  quantity: number;
  unit: string;
  targetPrice?: number;
  currency: string;
  deliveryDate: string;
  destinationMarket: string; // e.g. 'EU / Germany', 'USA', 'UK', 'Japan'
  requiredCapabilities?: string[];
  status: RfqStatus;
  attachmentUrl?: string;
  createdAt: string;
  quotationCount?: number;
}

export type QuotationStatus = 'submitted' | 'accepted' | 'declined' | 'negotiating';

export interface Quotation {
  id: string;
  buyerRequestId: string;
  factoryId: string;
  factoryName: string;
  submittedBy: string;
  quotedPrice: number;
  currency: string;
  leadTimeDays: number;
  validityDate: string;
  terms: string;
  status: QuotationStatus;
  createdAt: string;
}

export type InquiryStatus = 'pending' | 'responded' | 'in_discussion' | 'closed';

export interface Inquiry {
  id: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderCompany?: string;
  recipientId: string;
  factoryId?: string;
  factoryName?: string;
  supplierId?: string;
  supplierName?: string;
  buyerRequestId?: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface Job {
  id: string;
  employerId: string;
  companyName: string;
  companyLogo?: string;
  title: string;
  department: 'Merchandising' | 'Production & Planning' | 'Quality Assurance (QA/QC)' | 'IE & Work Study' | 'Textile Engineering' | 'Compliance & HR' | 'Supply Chain' | 'CAD & Pattern';
  location: string;
  employmentType: 'Full-time' | 'Contractual' | 'Part-time';
  experienceRequired: string;
  salaryMin?: number;
  salaryMax?: number;
  currency: string;
  deadline: string;
  description: string;
  requirements: string[];
  status: 'active' | 'closed' | 'draft';
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  resumeUrl?: string;
  resumeFileName?: string;
  coverLetter: string;
  status: 'submitted' | 'reviewing' | 'shortlisted' | 'rejected';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  notificationType: 'inquiry' | 'rfq' | 'quotation' | 'verification' | 'job' | 'system';
  readAt?: string;
  linkUrl?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail?: string;
  actorName: string;
  actorRole?: string;
  action: string;
  entityType:
    | 'factory'
    | 'supplier'
    | 'buyer'
    | 'user'
    | 'admin'
    | 'rfq'
    | 'job'
    | 'certification'
    | 'document'
    | 'settings'
    | 'security'
    | 'registration';
  entityId: string;
  previousValue?: string;
  updatedValue?: string;
  actionResult?: 'success' | 'denied' | 'failed';
  details?: string;
  createdAt: string;
}

export interface SiteSettings {
  platformName: string;
  tagline: string;
  maintenanceMode: boolean;
  allowPublicRegistration: boolean;
  requireFactoryVerificationForBids: boolean;
  certExpiryAlertDays: number;
  sessionTimeoutHours: number;
  maxLoginAttemptsPerWindow: number;
  supportEmail: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalFactories: number;
  totalSuppliers: number;
  totalBuyers: number;
  pendingFactoryApprovals: number;
  pendingSupplierApprovals: number;
  pendingBuyerApprovals: number;
  approvedRegistrations: number;
  rejectedRegistrations: number;
  suspendedRecords: number;
  totalRfqs: number;
  totalJobs: number;
  totalInquiries: number;
  recentRegistrations: Array<{
    id: string;
    kind: 'user' | 'factory' | 'supplier' | 'buyer';
    name: string;
    email?: string;
    location?: string;
    status: string;
    createdAt: string;
  }>;
}

export interface IndustryInsight {
  id: string;
  title: string;
  category: 'Export Trends' | 'Sustainability & ESG' | 'Automation & Tech' | 'Compliance & Standards' | 'Market Report';
  summary: string;
  content: string;
  author: string;
  source: string;
  publishedAt: string;
  readTime: string;
  imageUrl: string;
}
