export type SupplierAdminStatus =
  | 'Incomplete'
  | 'Pending Review'
  | 'Verified'
  | 'Rejected';

export type CertificateVerificationStatus =
  | 'Pending Review'
  | 'Verified'
  | 'Rejected';

export type UploadedFileKind = 'image' | 'pdf' | 'video' | 'document';

export interface UploadedAsset {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  kind: UploadedFileKind;
  /** Data URL or object URL for local preview; replace with signed S3/Supabase URL on backend */
  url: string;
  uploadedAt: string;
  /** Optional server-side file identifier once backend upload completes */
  serverFileId?: string;
}

export interface SupplierCompanyInfo {
  companyName: string;
  factoryName: string;
  establishedYear: string;
  businessType: string;
  ownershipType: string;
  tradeLicenseNumber: string;
  tinNumber: string;
  binNumber: string;
  companyWebsite: string;
  officialEmail: string;
  contactNumber: string;
  logo?: UploadedAsset | null;
}

export interface SupplierLocationInfo {
  division: string;
  district: string;
  upazila: string;
  factoryAddress: string;
  headOfficeAddress: string;
  sameAsFactoryAddress: boolean;
  googleMapsLocation: string;
  postalCode: string;
}

export type SupplierFactoryCategory =
  | 'Knitwear'
  | 'Woven'
  | 'Sweater'
  | 'Denim'
  | 'Textile'
  | 'Dyeing'
  | 'Printing'
  | 'Embroidery'
  | 'Washing'
  | 'Accessories';

export interface SupplierProductEntry {
  id: string;
  name: string;
  category: string;
  description: string;
}

export interface SupplierBusinessDetails {
  factoryCategories: SupplierFactoryCategory[];
  productDetails: string;
  productLines: SupplierProductEntry[];
  exportMarkets: string[];
  moq: string;
  moqUnit: 'pcs' | 'dozens' | 'kg' | 'yards' | 'meters' | 'sets';
  oemOdmCapability: 'OEM Only' | 'ODM Only' | 'Both OEM & ODM' | 'CMT / Sub-Contract';
  leadTimeDays: string;
}

export interface SupplierProductionCapacity {
  monthlyCapacity: string;
  monthlyUnit: 'pcs' | 'dozens' | 'kg' | 'yards' | 'meters';
  annualCapacity: string;
  autoCalcAnnual: boolean;
  numberOfLines: string;
  totalEmployees: string;
  factoryFloors: string;
  totalFactoryArea: string;
  areaUnit: 'sq ft' | 'sq m';
  workingShifts: string;
  workingHoursPerShift: string;
  peakSeasonNote: string;
}

export interface SupplierMachineItem {
  id: string;
  machineName: string;
  brand: string;
  model: string;
  quantity: string;
  installationYear: string;
  machineImage?: UploadedAsset | null;
}

export type PresetCertificationCode =
  | 'ISO 9001'
  | 'ISO 14001'
  | 'OEKO-TEX'
  | 'GOTS'
  | 'GRS'
  | 'WRAP'
  | 'BSCI'
  | 'SEDEX / SMETA'
  | 'LEED'
  | 'Higg FEM'
  | 'Higg FSLM'
  | 'SA8000'
  | 'OCS'
  | 'RCS'
  | 'Other Certifications';

export interface SupplierCertificationRecord {
  id: string;
  /** Matches one of the 15 card keys */
  categoryKey: PresetCertificationCode;
  isCustom?: boolean;
  certificateName: string;
  certificateNumber: string;
  issuingOrganization: string;
  issueDate: string;
  expiryDate: string;
  pdfFile?: UploadedAsset | null;
  imageFile?: UploadedAsset | null;
  /** ALWAYS defaults to 'Pending Review' on upload; only LinkRMG Admin can change this */
  verificationStatus: CertificateVerificationStatus;
  adminRemarks?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export type FacilityKey =
  | 'production_floor'
  | 'warehouse'
  | 'generator'
  | 'boiler'
  | 'etp'
  | 'fire_safety'
  | 'medical'
  | 'canteen'
  | 'worker_safety'
  | 'solar_energy';

export interface SupplierFacilityItem {
  key: FacilityKey;
  available: boolean;
  notes: string;
  capacityLabel: string;
  images: UploadedAsset[];
}

export type ManagementRoleKey =
  | 'factory_owner'
  | 'managing_director'
  | 'general_manager'
  | 'production_manager'
  | 'compliance_manager'
  | 'merchandising_manager';

export interface ManagementContact {
  id: string;
  roleKey?: ManagementRoleKey;
  roleTitle: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  isPrimary?: boolean;
  isCustom?: boolean;
}

export type DocumentVaultKey =
  | 'tradeLicense'
  | 'erc'
  | 'irc'
  | 'fireLicense'
  | 'environmentClearance'
  | 'companyProfilePdf'
  | 'productCatalog';

export interface SupplierDocumentsGallery {
  tradeLicense: UploadedAsset[];
  erc: UploadedAsset[];
  irc: UploadedAsset[];
  fireLicense: UploadedAsset[];
  environmentClearance: UploadedAsset[];
  companyProfilePdf: UploadedAsset[];
  productCatalog: UploadedAsset[];
  factoryImages: UploadedAsset[];
  productionVideos: UploadedAsset[];
  coverImageId?: string;
}

export interface SupplierRegistrationAuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  remarks?: string;
}

export interface SupplierRegistrationData {
  id: string;
  ownerId: string;
  linkedSupplierId?: string;
  adminStatus: SupplierAdminStatus;
  adminRemarks?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt?: string;
  lastSavedAt: string;
  createdAt: string;
  completionPercentage: number;

  companyInfo: SupplierCompanyInfo;
  locationInfo: SupplierLocationInfo;
  businessDetails: SupplierBusinessDetails;
  productionCapacity: SupplierProductionCapacity;
  machinery: SupplierMachineItem[];
  certifications: SupplierCertificationRecord[];
  facilities: Record<FacilityKey, SupplierFacilityItem>;
  management: ManagementContact[];
  documentsGallery: SupplierDocumentsGallery;
  auditTrail: SupplierRegistrationAuditEvent[];
}
