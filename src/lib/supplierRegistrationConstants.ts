import {
  FacilityKey,
  ManagementContact,
  ManagementRoleKey,
  PresetCertificationCode,
  SupplierAdminStatus,
  SupplierFacilityItem,
  SupplierFactoryCategory,
  SupplierRegistrationData,
} from '../types/supplierRegistration';
import { BANGLADESH_DIVISIONS } from './factoryConstants';

export { BANGLADESH_DIVISIONS };

export const BUSINESS_TYPES = [
  'RMG Manufacturer (Direct Exporter)',
  'Composite Textile & Apparel Group',
  'Fabric & Yarn Mill',
  'Trims, Buttons & Accessories Supplier',
  'Dyeing, Washing & Finishing Unit',
  'Printing & Embroidery Specialist',
  'Packaging & Carton Supplier',
  'Industrial Machinery & Spare Parts',
  'Accredited Testing & Inspection Lab',
  'Buying House / Sourcing Partner',
];

export const OWNERSHIP_TYPES_SUPPLIER = [
  'Private Limited Company (Ltd.)',
  'Public Limited Company (PLC)',
  'Sole Proprietorship',
  'Partnership Firm',
  'Joint Venture (Local + Foreign)',
  '100% Foreign-Owned (EPZ / BEZA)',
];

export interface FactoryCategoryMeta {
  id: SupplierFactoryCategory;
  label: string;
  description: string;
  accent: string;
}

export const FACTORY_CATEGORY_OPTIONS: FactoryCategoryMeta[] = [
  { id: 'Knitwear', label: 'Knitwear', description: 'T-shirts, polo, hoodies, fleece & activewear', accent: 'from-emerald-500 to-teal-600' },
  { id: 'Woven', label: 'Woven', description: 'Shirts, trousers, chinos, blazers & dresses', accent: 'from-teal-500 to-cyan-600' },
  { id: 'Sweater', label: 'Sweater', description: 'Flat-knit pullovers, cardigans & jacquards', accent: 'from-green-500 to-emerald-600' },
  { id: 'Denim', label: 'Denim', description: 'Jeans, jackets, selvedge & sustainable wash', accent: 'from-sky-600 to-indigo-600' },
  { id: 'Textile', label: 'Textile', description: 'Spinning, yarn, greige & finished fabrics', accent: 'from-emerald-600 to-green-700' },
  { id: 'Dyeing', label: 'Dyeing', description: 'Yarn, fabric & garment dyeing with ETP', accent: 'from-indigo-500 to-violet-600' },
  { id: 'Printing', label: 'Printing', description: 'Screen, DTG, sublimation & AOP rotary', accent: 'from-amber-500 to-orange-600' },
  { id: 'Embroidery', label: 'Embroidery', description: 'Multi-head computerized, chenille & appliqué', accent: 'from-rose-500 to-pink-600' },
  { id: 'Washing', label: 'Washing', description: 'Enzyme, stone, laser, ozone & garment wash', accent: 'from-cyan-500 to-blue-600' },
  { id: 'Accessories', label: 'Accessories', description: 'Zippers, buttons, labels, polybags & cartons', accent: 'from-lime-600 to-emerald-600' },
];

export const EXPORT_MARKETS_LIST = [
  'European Union (EU)',
  'Germany',
  'United Kingdom (UK)',
  'United States (USA)',
  'France',
  'Spain',
  'Italy',
  'Netherlands',
  'Sweden & Nordics',
  'Denmark',
  'Poland',
  'Canada',
  'Japan',
  'Australia',
  'South Korea',
  'UAE & Middle East',
  'Saudi Arabia',
  'Brazil & Latin America',
  'Turkey',
  'India',
  'China',
  'Domestic Bangladesh RMG',
];

export const MACHINE_BRAND_SUGGESTIONS = [
  'Juki',
  'Brother',
  'Jack',
  'Siruba',
  'Pegasus',
  'Kansai Special',
  'Shima Seiki',
  'Stoll',
  'Mayer & Cie',
  'Fukuhara',
  'Lectra',
  'Gerber',
  'Jeanologia',
  'Tonello',
  'Barudan',
  'Tajima',
  'MHM',
  'Thies',
  'Fong’s',
];

export interface CertificationCardMeta {
  key: PresetCertificationCode;
  shortName: string;
  fullName: string;
  category: 'Quality' | 'Environmental' | 'Social Compliance' | 'Organic & Recycled' | 'Building & Green' | 'Custom';
  defaultIssuer: string;
  summary: string;
  badgeColor: string;
}

export const CERTIFICATION_CARDS: CertificationCardMeta[] = [
  {
    key: 'ISO 9001',
    shortName: 'ISO 9001',
    fullName: 'ISO 9001:2015 Quality Management',
    category: 'Quality',
    defaultIssuer: 'Bureau Veritas / SGS / TÜV',
    summary: 'Global quality management systems standard.',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    key: 'ISO 14001',
    shortName: 'ISO 14001',
    fullName: 'ISO 14001:2015 Environmental Management',
    category: 'Environmental',
    defaultIssuer: 'TÜV Rheinland / Bureau Veritas',
    summary: 'Environmental impact & resource efficiency control.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    key: 'OEKO-TEX',
    shortName: 'OEKO-TEX',
    fullName: 'OEKO-TEX Standard 100',
    category: 'Environmental',
    defaultIssuer: 'Hohenstein / TESTEX / Centexbel',
    summary: 'Harmful-substance-free textile testing certification.',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    key: 'GOTS',
    shortName: 'GOTS',
    fullName: 'Global Organic Textile Standard',
    category: 'Organic & Recycled',
    defaultIssuer: 'Control Union / GCL / Ecocert',
    summary: 'Organic fiber traceability & eco-social processing.',
    badgeColor: 'bg-green-50 text-green-700 border-green-200',
  },
  {
    key: 'GRS',
    shortName: 'GRS',
    fullName: 'Global Recycled Standard',
    category: 'Organic & Recycled',
    defaultIssuer: 'Control Union / USB / Intertek',
    summary: 'Verified recycled content & chain of custody.',
    badgeColor: 'bg-lime-50 text-lime-800 border-lime-200',
  },
  {
    key: 'WRAP',
    shortName: 'WRAP',
    fullName: 'Worldwide Responsible Accredited Production',
    category: 'Social Compliance',
    defaultIssuer: 'WRAP (Intertek / UL / SGS)',
    summary: '12 principles of safe, lawful & ethical manufacturing.',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    key: 'BSCI',
    shortName: 'BSCI',
    fullName: 'amfori BSCI Social Audit',
    category: 'Social Compliance',
    defaultIssuer: 'amfori / SGS / Bureau Veritas',
    summary: 'European supply-chain labor & human rights audit.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    key: 'SEDEX / SMETA',
    shortName: 'SEDEX / SMETA',
    fullName: 'Sedex Members Ethical Trade Audit (4-Pillar)',
    category: 'Social Compliance',
    defaultIssuer: 'Intertek / SGS / UL / Elevate',
    summary: 'Global labor, H&S, environment & ethics audit.',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    key: 'LEED',
    shortName: 'LEED',
    fullName: 'USGBC LEED Green Building',
    category: 'Building & Green',
    defaultIssuer: 'U.S. Green Building Council (USGBC)',
    summary: 'Platinum / Gold / Silver certified green factory.',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    key: 'Higg FEM',
    shortName: 'Higg FEM',
    fullName: 'Higg Facility Environmental Module',
    category: 'Environmental',
    defaultIssuer: 'Worldly / Cascale Verified',
    summary: 'Energy, water, wastewater & chemical footprint.',
    badgeColor: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  {
    key: 'Higg FSLM',
    shortName: 'Higg FSLM',
    fullName: 'Higg Facility Social & Labor Module',
    category: 'Social Compliance',
    defaultIssuer: 'SLCP / Worldly Verified',
    summary: 'Converged social & labor assessment framework.',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    key: 'SA8000',
    shortName: 'SA8000',
    fullName: 'Social Accountability 8000',
    category: 'Social Compliance',
    defaultIssuer: 'SAI / RINA / SGS',
    summary: 'International workplace social accountability standard.',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    key: 'OCS',
    shortName: 'OCS',
    fullName: 'Organic Content Standard',
    category: 'Organic & Recycled',
    defaultIssuer: 'Textile Exchange / Control Union',
    summary: 'Verifies presence & amount of organic raw material.',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    key: 'RCS',
    shortName: 'RCS',
    fullName: 'Recycled Claim Standard',
    category: 'Organic & Recycled',
    defaultIssuer: 'Textile Exchange / GCL / USB',
    summary: 'Tracks recycled input materials across supply chain.',
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    key: 'Other Certifications',
    shortName: 'Other',
    fullName: 'Custom / Other Certification',
    category: 'Custom',
    defaultIssuer: 'Accredited Issuing Body',
    summary: 'Add ISO 45001, RSC/Accord, Better Cotton, C-TPAT, etc.',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
  },
];

export interface FacilityMeta {
  key: FacilityKey;
  title: string;
  subtitle: string;
  placeholderNote: string;
  placeholderCapacity: string;
}

export const FACILITY_OPTIONS: FacilityMeta[] = [
  {
    key: 'production_floor',
    title: 'Production Floor',
    subtitle: 'Sewing, knitting, cutting & finishing halls',
    placeholderNote: 'e.g. Air-cooled modular lines with LED lighting & overhead hangers',
    placeholderCapacity: 'e.g. 85,000 sq ft',
  },
  {
    key: 'warehouse',
    title: 'Warehouse',
    subtitle: 'Raw fabric, trims & finished goods storage',
    placeholderNote: 'e.g. Humidity-controlled racking system with barcode inventory',
    placeholderCapacity: 'e.g. 22,000 sq ft',
  },
  {
    key: 'generator',
    title: 'Generator',
    subtitle: 'Uninterrupted power backup system',
    placeholderNote: 'e.g. Caterpillar & Perkins diesel/gas generators with auto-sync',
    placeholderCapacity: 'e.g. 2 × 1,250 kVA',
  },
  {
    key: 'boiler',
    title: 'Boiler',
    subtitle: 'Steam generation for ironing, dyeing & wash',
    placeholderNote: 'e.g. Low-emission gas boiler with condensate recovery',
    placeholderCapacity: 'e.g. 6 Ton/Hr',
  },
  {
    key: 'etp',
    title: 'ETP',
    subtitle: 'Effluent Treatment Plant (Zero Liquid Discharge)',
    placeholderNote: 'e.g. Biological + chemical ETP meeting DoE & ZDHC standards',
    placeholderCapacity: 'e.g. 120 m³/Hr',
  },
  {
    key: 'fire_safety',
    title: 'Fire Safety System',
    subtitle: 'Hydrants, sprinklers, alarms & escape routes',
    placeholderNote: 'e.g. NFPA-compliant addressable alarm, auto sprinklers & fire doors',
    placeholderCapacity: 'e.g. RSC Approved',
  },
  {
    key: 'medical',
    title: 'Medical Facilities',
    subtitle: 'On-site clinic, doctor, nurse & first-aid',
    placeholderNote: 'e.g. Full-time MBBS doctor, 2 nurses, isolation bed & free medicine',
    placeholderCapacity: 'e.g. 24/7 Shift Coverage',
  },
  {
    key: 'canteen',
    title: 'Canteen',
    subtitle: 'Hygienic worker dining & filtered water',
    placeholderNote: 'e.g. Subsidized meals, RO drinking water & dedicated seating hall',
    placeholderCapacity: 'e.g. 600 Seats / Shift',
  },
  {
    key: 'worker_safety',
    title: 'Worker Safety',
    subtitle: 'PPE, childcare, ventilation & safety committee',
    placeholderNote: 'e.g. Dedicated childcare center, Safety Committee, PPE & ergonomic chairs',
    placeholderCapacity: 'e.g. 100% PPE Compliance',
  },
  {
    key: 'solar_energy',
    title: 'Solar Energy',
    subtitle: 'Rooftop PV panels & renewable transition',
    placeholderNote: 'e.g. Grid-tied rooftop solar array reducing carbon emissions',
    placeholderCapacity: 'e.g. 1.2 MWp Rooftop',
  },
];

export const DEFAULT_MANAGEMENT_ROLES: { roleKey: ManagementRoleKey; roleTitle: string }[] = [
  { roleKey: 'factory_owner', roleTitle: 'Factory Owner' },
  { roleKey: 'managing_director', roleTitle: 'Managing Director' },
  { roleKey: 'general_manager', roleTitle: 'General Manager' },
  { roleKey: 'production_manager', roleTitle: 'Production Manager' },
  { roleKey: 'compliance_manager', roleTitle: 'Compliance Manager' },
  { roleKey: 'merchandising_manager', roleTitle: 'Merchandising Manager' },
];

export function createEmptyFacilities(): Record<FacilityKey, SupplierFacilityItem> {
  return FACILITY_OPTIONS.reduce((acc, f) => {
    acc[f.key] = {
      key: f.key,
      available: false,
      notes: '',
      capacityLabel: '',
      images: [],
    };
    return acc;
  }, {} as Record<FacilityKey, SupplierFacilityItem>);
}

export function createEmptyManagement(): ManagementContact[] {
  return DEFAULT_MANAGEMENT_ROLES.map((r, i) => ({
    id: `mgmt-${r.roleKey}`,
    roleKey: r.roleKey,
    roleTitle: r.roleTitle,
    name: '',
    email: '',
    phone: '',
    whatsapp: '',
    isPrimary: i === 1, // Managing Director default primary
    isCustom: false,
  }));
}

export function createEmptySupplierRegistration(
  ownerId = 'guest-supplier',
  email = '',
  phone = ''
): SupplierRegistrationData {
  const now = new Date().toISOString();
  const base: SupplierRegistrationData = {
    id: `supreg-${Date.now()}`,
    ownerId,
    adminStatus: 'Incomplete',
    lastSavedAt: now,
    createdAt: now,
    completionPercentage: 0,
    companyInfo: {
      companyName: '',
      factoryName: '',
      establishedYear: '',
      businessType: '',
      ownershipType: '',
      tradeLicenseNumber: '',
      tinNumber: '',
      binNumber: '',
      companyWebsite: '',
      officialEmail: email,
      contactNumber: phone,
      logo: null,
    },
    locationInfo: {
      division: 'Dhaka',
      district: 'Gazipur',
      upazila: 'Gazipur Sadar',
      factoryAddress: '',
      headOfficeAddress: '',
      sameAsFactoryAddress: false,
      googleMapsLocation: '',
      postalCode: '',
    },
    businessDetails: {
      factoryCategories: [],
      productDetails: '',
      productLines: [],
      exportMarkets: [],
      moq: '',
      moqUnit: 'pcs',
      oemOdmCapability: 'Both OEM & ODM',
      leadTimeDays: '45-60 days',
    },
    productionCapacity: {
      monthlyCapacity: '',
      monthlyUnit: 'pcs',
      annualCapacity: '',
      autoCalcAnnual: true,
      numberOfLines: '',
      totalEmployees: '',
      factoryFloors: '',
      totalFactoryArea: '',
      areaUnit: 'sq ft',
      workingShifts: '1',
      workingHoursPerShift: '8',
      peakSeasonNote: '',
    },
    machinery: [
      {
        id: `mac-init-${Date.now()}`,
        machineName: '',
        brand: '',
        model: '',
        quantity: '',
        installationYear: '',
        machineImage: null,
      },
    ],
    certifications: [],
    facilities: createEmptyFacilities(),
    management: createEmptyManagement(),
    documentsGallery: {
      tradeLicense: [],
      erc: [],
      irc: [],
      fireLicense: [],
      environmentClearance: [],
      companyProfilePdf: [],
      productCatalog: [],
      factoryImages: [],
      productionVideos: [],
    },
    auditTrail: [
      {
        id: `audit-${Date.now()}`,
        timestamp: now,
        actor: 'System',
        action: 'Registration draft initialized',
      },
    ],
  };
  base.completionPercentage = calculateSupplierCompletion(base);
  return base;
}

export function createSampleSupplierRegistration(ownerId = 'user-supplier-1'): SupplierRegistrationData {
  const now = new Date().toISOString();
  const sampleFacilities = createEmptyFacilities();
  sampleFacilities.production_floor = {
    key: 'production_floor',
    available: true,
    capacityLabel: '145,000 sq ft',
    notes: 'Modular lean sewing halls with automated fabric spreader, LED daylighting & real-time QC tracking.',
    images: [
      {
        id: 'fac-img-pf-1',
        name: 'production-floor-overview.jpg',
        sizeBytes: 428000,
        mimeType: 'image/jpeg',
        kind: 'image',
        url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1000&q=80',
        uploadedAt: now,
      },
    ],
  };
  sampleFacilities.warehouse = {
    key: 'warehouse',
    available: true,
    capacityLabel: '32,000 sq ft',
    notes: 'Climate-regulated fabric & trims warehouse with RFID barcode inventory tracking.',
    images: [],
  };
  sampleFacilities.generator = {
    key: 'generator',
    available: true,
    capacityLabel: '2 × 1,500 kVA',
    notes: 'Synchronized gas & diesel backup generators ensuring zero production downtime.',
    images: [],
  };
  sampleFacilities.boiler = {
    key: 'boiler',
    available: true,
    capacityLabel: '8 Ton/Hr',
    notes: 'High-efficiency steam boiler with automated condensate recovery loop.',
    images: [],
  };
  sampleFacilities.etp = {
    key: 'etp',
    available: true,
    capacityLabel: '150 m³/Hr',
    notes: 'Biological + chemical ETP compliant with Bangladesh DoE & ZDHC wastewater guidelines.',
    images: [],
  };
  sampleFacilities.fire_safety = {
    key: 'fire_safety',
    available: true,
    capacityLabel: 'RSC Approved',
    notes: 'Addressable smoke/heat detection, auto-sprinkler risers, fire-rated doors & trained brigade.',
    images: [],
  };
  sampleFacilities.medical = {
    key: 'medical',
    available: true,
    capacityLabel: '24/7 Clinic',
    notes: 'On-site MBBS doctor, 2 licensed nurses, dedicated first-aid bays & complimentary medicine.',
    images: [],
  };
  sampleFacilities.canteen = {
    key: 'canteen',
    available: true,
    capacityLabel: '850 Seats',
    notes: 'Subsidized nutritious dining, RO purified drinking water stations & separate prayer rooms.',
    images: [],
  };
  sampleFacilities.worker_safety = {
    key: 'worker_safety',
    available: true,
    capacityLabel: '100% PPE',
    notes: 'Daycare center, anti-fatigue mats, ergonomic seating & elected Safety Committee.',
    images: [],
  };
  sampleFacilities.solar_energy = {
    key: 'solar_energy',
    available: true,
    capacityLabel: '1.8 MWp Rooftop',
    notes: 'Rooftop solar PV plant supplying ~28% of daytime sewing & lighting demand.',
    images: [],
  };

  const sample: SupplierRegistrationData = {
    id: `supreg-sample-emerald`,
    ownerId,
    adminStatus: 'Pending Review',
    lastSavedAt: now,
    createdAt: now,
    submittedAt: now,
    completionPercentage: 0,
    companyInfo: {
      companyName: 'Emerald Crest Apparels & Textiles Ltd.',
      factoryName: 'Emerald Crest Unit-2 (Gazipur Green Complex)',
      establishedYear: '2014',
      businessType: 'Composite Textile & Apparel Group',
      ownershipType: 'Private Limited Company (Ltd.)',
      tradeLicenseNumber: 'TRAD/DNCC/094821/2026',
      tinNumber: '584920319472',
      binNumber: '003849201-0103',
      companyWebsite: 'https://emeraldcrest-rmg.com.bd',
      officialEmail: 'export@emeraldcrest-rmg.com.bd',
      contactNumber: '+880 1711-584920',
      logo: null,
    },
    locationInfo: {
      division: 'Dhaka',
      district: 'Gazipur',
      upazila: 'Kaliakoir',
      factoryAddress: 'Plot 42-45, Shafipur Industrial Zone, Kaliakoir, Gazipur',
      headOfficeAddress: 'House 18, Road 11, Sector 4, Uttara, Dhaka-1230',
      sameAsFactoryAddress: false,
      googleMapsLocation: 'https://maps.google.com/?q=24.0411,90.2442',
      postalCode: '1751',
    },
    businessDetails: {
      factoryCategories: ['Knitwear', 'Denim', 'Dyeing', 'Washing', 'Printing'],
      productDetails:
        'Vertical knitwear & sustainable denim manufacturer specializing in GOTS-certified organic cotton t-shirts, heavyweight fleece hoodies, polo shirts, and laser-finished stretch denim bottoms for EU, UK, and North American retailers.',
      productLines: [
        { id: 'pl-1', name: 'Organic Cotton Crew & Polo Tees', category: 'Knitwear', description: '160–240 GSM ring-spun & organic combed cotton' },
        { id: 'pl-2', name: 'Heavyweight Fleece Hoodies & Joggers', category: 'Knitwear', description: '300–420 GSM brushed terry & garment-dyed finishes' },
        { id: 'pl-3', name: 'Laser-Washed Stretch Denim Jeans', category: 'Denim', description: 'Low-impact ozone wash & recycled elastane blends' },
      ],
      exportMarkets: ['European Union (EU)', 'Germany', 'United Kingdom (UK)', 'United States (USA)', 'Sweden & Nordics', 'Canada', 'Japan'],
      moq: '2500',
      moqUnit: 'pcs',
      oemOdmCapability: 'Both OEM & ODM',
      leadTimeDays: '45-60 days',
    },
    productionCapacity: {
      monthlyCapacity: '650000',
      monthlyUnit: 'pcs',
      annualCapacity: '7800000',
      autoCalcAnnual: true,
      numberOfLines: '28',
      totalEmployees: '2450',
      factoryFloors: '6',
      totalFactoryArea: '215000',
      areaUnit: 'sq ft',
      workingShifts: '1',
      workingHoursPerShift: '8',
      peakSeasonNote: 'Up to 15% scalable surge capacity via 2nd shift during AW/SS peak orders.',
    },
    machinery: [
      { id: 'm-1', machineName: 'Single Needle Lockstitch', brand: 'Juki', model: 'DDL-9000C-FMS', quantity: '420', installationYear: '2023', machineImage: null },
      { id: 'm-2', machineName: '4-Thread Overlock Machine', brand: 'Pegasus', model: 'M952-52-2x4', quantity: '185', installationYear: '2022', machineImage: null },
      { id: 'm-3', machineName: 'Circular Knitting Machine', brand: 'Mayer & Cie', model: 'Relanit 3.2 HS', quantity: '34', installationYear: '2021', machineImage: null },
      { id: 'm-4', machineName: 'Automated Fabric Cutter', brand: 'Lectra', model: 'VectorFashion iQ', quantity: '4', installationYear: '2024', machineImage: null },
      { id: 'm-5', machineName: 'Laser Denim Finishing Unit', brand: 'Jeanologia', model: 'FlexiPro G2', quantity: '6', installationYear: '2024', machineImage: null },
    ],
    certifications: [
      {
        id: 'cert-s-1',
        categoryKey: 'LEED',
        certificateName: 'LEED Platinum v4.1 O+M',
        certificateNumber: 'USGBC-BD-10048291',
        issuingOrganization: 'U.S. Green Building Council (USGBC)',
        issueDate: '2023-05-15',
        expiryDate: '2028-05-14',
        verificationStatus: 'Pending Review', // Never auto-verified!
      },
      {
        id: 'cert-s-2',
        categoryKey: 'OEKO-TEX',
        certificateName: 'OEKO-TEX Standard 100 Class I',
        certificateNumber: 'BEFO 082941 TESTEX',
        issuingOrganization: 'TESTEX AG',
        issueDate: '2025-03-01',
        expiryDate: '2027-02-28',
        verificationStatus: 'Pending Review',
      },
      {
        id: 'cert-s-3',
        categoryKey: 'GOTS',
        certificateName: 'GOTS Scope Certificate v7.0',
        certificateNumber: 'CU849201GOTS-2025',
        issuingOrganization: 'Control Union Certifications',
        issueDate: '2025-01-10',
        expiryDate: '2027-01-09',
        verificationStatus: 'Pending Review',
      },
      {
        id: 'cert-s-4',
        categoryKey: 'BSCI',
        certificateName: 'amfori BSCI Audit (Grade A)',
        certificateNumber: 'AMFORI-BD-2025-9941',
        issuingOrganization: 'Bureau Veritas',
        issueDate: '2025-06-20',
        expiryDate: '2027-06-19',
        verificationStatus: 'Pending Review',
      },
      {
        id: 'cert-s-5',
        categoryKey: 'WRAP',
        certificateName: 'WRAP Gold Certification',
        certificateNumber: 'WRAP-GOLD-49201',
        issuingOrganization: 'Worldwide Responsible Accredited Production',
        issueDate: '2025-08-01',
        expiryDate: '2027-07-31',
        verificationStatus: 'Pending Review',
      },
    ],
    facilities: sampleFacilities,
    management: [
      { id: 'mgmt-factory_owner', roleKey: 'factory_owner', roleTitle: 'Factory Owner', name: 'Alhaj Kamrul Hassan', email: 'chairman@emeraldcrest-rmg.com.bd', phone: '+880 1711-584901', whatsapp: '+880 1711-584901', isPrimary: false },
      { id: 'mgmt-managing_director', roleKey: 'managing_director', roleTitle: 'Managing Director', name: 'Nusrat Jahan Chowdhury', email: 'md@emeraldcrest-rmg.com.bd', phone: '+880 1711-584902', whatsapp: '+880 1711-584902', isPrimary: true },
      { id: 'mgmt-general_manager', roleKey: 'general_manager', roleTitle: 'General Manager', name: 'Mahfuzur Rahman', email: 'gm@emeraldcrest-rmg.com.bd', phone: '+880 1713-220145', whatsapp: '+880 1713-220145' },
      { id: 'mgmt-production_manager', roleKey: 'production_manager', roleTitle: 'Production Manager', name: 'Engr. Sajidul Islam', email: 'production@emeraldcrest-rmg.com.bd', phone: '+880 1715-994012', whatsapp: '+880 1715-994012' },
      { id: 'mgmt-compliance_manager', roleKey: 'compliance_manager', roleTitle: 'Compliance Manager', name: 'Farhana Yasmin', email: 'compliance@emeraldcrest-rmg.com.bd', phone: '+880 1819-403921', whatsapp: '+880 1819-403921' },
      { id: 'mgmt-merchandising_manager', roleKey: 'merchandising_manager', roleTitle: 'Merchandising Manager', name: 'Tariqul Alam', email: 'merchandiser@emeraldcrest-rmg.com.bd', phone: '+880 1911-883420', whatsapp: '+880 1911-883420' },
    ],
    documentsGallery: {
      tradeLicense: [
        {
          id: 'doc-tl-1',
          name: 'Trade_License_2026_DNCC.pdf',
          sizeBytes: 612400,
          mimeType: 'application/pdf',
          kind: 'pdf',
          url: '',
          uploadedAt: now,
        },
      ],
      erc: [
        {
          id: 'doc-erc-1',
          name: 'ERC_Export_Registration_2026.pdf',
          sizeBytes: 428100,
          mimeType: 'application/pdf',
          kind: 'pdf',
          url: '',
          uploadedAt: now,
        },
      ],
      irc: [],
      fireLicense: [
        {
          id: 'doc-fl-1',
          name: 'Fire_Safety_License_FSCD.pdf',
          sizeBytes: 518000,
          mimeType: 'application/pdf',
          kind: 'pdf',
          url: '',
          uploadedAt: now,
        },
      ],
      environmentClearance: [
        {
          id: 'doc-ec-1',
          name: 'DoE_Environment_Clearance_2026.pdf',
          sizeBytes: 742000,
          mimeType: 'application/pdf',
          kind: 'pdf',
          url: '',
          uploadedAt: now,
        },
      ],
      companyProfilePdf: [],
      productCatalog: [],
      factoryImages: [
        {
          id: 'gal-s-1',
          name: 'Factory-Exterior-Green-Campus.jpg',
          sizeBytes: 512000,
          mimeType: 'image/jpeg',
          kind: 'image',
          url: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=80',
          uploadedAt: now,
        },
        {
          id: 'gal-s-2',
          name: 'Automated-Sewing-Floor.jpg',
          sizeBytes: 468000,
          mimeType: 'image/jpeg',
          kind: 'image',
          url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1000&q=80',
          uploadedAt: now,
        },
        {
          id: 'gal-s-3',
          name: 'Fabric-Quality-Inspection.jpg',
          sizeBytes: 394000,
          mimeType: 'image/jpeg',
          kind: 'image',
          url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1000&q=80',
          uploadedAt: now,
        },
      ],
      productionVideos: [],
      coverImageId: 'gal-s-1',
    },
    auditTrail: [
      {
        id: `audit-s-1`,
        timestamp: now,
        actor: 'Emerald Crest Admin',
        action: 'Loaded sample supplier profile for preview',
        remarks: 'Uploaded certifications remain strictly Pending Review until verified by LinkRMG Admin.',
      },
    ],
  };

  sample.completionPercentage = calculateSupplierCompletion(sample);
  return sample;
}

export interface StepCompletionBreakdown {
  step: number;
  label: string;
  weight: number;
  earned: number;
  percentage: number;
  isComplete: boolean;
}

export function getSupplierStepCompletion(data: SupplierRegistrationData): StepCompletionBreakdown[] {
  const c = data.companyInfo;
  const companyChecks = [
    c.companyName,
    c.factoryName,
    c.establishedYear,
    c.businessType,
    c.ownershipType,
    c.tradeLicenseNumber,
    c.tinNumber,
    c.binNumber,
    c.officialEmail,
    c.contactNumber,
  ];
  const companyRatio = companyChecks.filter((v) => String(v || '').trim().length > 0).length / companyChecks.length;

  const l = data.locationInfo;
  const locChecks = [l.division, l.district, l.upazila, l.factoryAddress, l.postalCode];
  const locRatio = locChecks.filter((v) => String(v || '').trim().length > 0).length / locChecks.length;

  const b = data.businessDetails;
  const bizScore =
    (b.factoryCategories.length > 0 ? 0.35 : 0) +
    (b.productDetails.trim().length >= 20 ? 0.25 : b.productDetails.trim().length > 0 ? 0.1 : 0) +
    (b.exportMarkets.length > 0 ? 0.2 : 0) +
    (b.moq.trim() ? 0.1 : 0) +
    (b.oemOdmCapability ? 0.1 : 0);

  const p = data.productionCapacity;
  const capChecks = [
    p.monthlyCapacity,
    p.annualCapacity,
    p.numberOfLines,
    p.totalEmployees,
    p.factoryFloors,
    p.totalFactoryArea,
    p.workingShifts,
  ];
  const capRatio = capChecks.filter((v) => String(v || '').trim().length > 0).length / capChecks.length;

  const validMachines = data.machinery.filter((m) => m.machineName.trim().length > 0 && Number(m.quantity) > 0);
  const macRatio = validMachines.length >= 2 ? 1 : validMachines.length === 1 ? 0.65 : 0;

  const certRatio = data.certifications.length >= 2 ? 1 : data.certifications.length === 1 ? 0.6 : 0;

  const activeFacilities = Object.values(data.facilities).filter((f) => f.available).length;
  const facRatio = Math.min(1, activeFacilities / 5);

  const filledManagers = data.management.filter((m) => m.name.trim().length > 0 && (m.email.trim() || m.phone.trim())).length;
  const mgmtRatio = Math.min(1, filledManagers / 4);

  const d = data.documentsGallery;
  const docCount =
    (d.tradeLicense.length > 0 ? 1 : 0) +
    (d.erc.length > 0 ? 1 : 0) +
    (d.fireLicense.length > 0 ? 1 : 0) +
    (d.environmentClearance.length > 0 ? 1 : 0) +
    (d.factoryImages.length > 0 ? 1 : 0) +
    (d.companyProfilePdf.length > 0 || d.productCatalog.length > 0 ? 0.5 : 0);
  const docRatio = Math.min(1, docCount / 4.5);

  const specs: { step: number; label: string; weight: number; ratio: number; isComplete: boolean }[] = [
    { step: 1, label: 'Company Information', weight: 15, ratio: companyRatio, isComplete: Boolean(c.companyName.trim() && c.officialEmail.trim() && c.contactNumber.trim() && c.tradeLicenseNumber.trim()) },
    { step: 2, label: 'Factory Location', weight: 10, ratio: locRatio, isComplete: Boolean(l.division && l.district && l.upazila && l.factoryAddress.trim()) },
    { step: 3, label: 'Business & Products', weight: 13, ratio: bizScore, isComplete: b.factoryCategories.length > 0 && b.exportMarkets.length > 0 && Boolean(b.moq.trim()) },
    { step: 4, label: 'Production Capacity', weight: 12, ratio: capRatio, isComplete: Boolean(p.monthlyCapacity && p.totalEmployees && p.numberOfLines) },
    { step: 5, label: 'Machinery & Equipment', weight: 10, ratio: macRatio, isComplete: validMachines.length > 0 },
    { step: 6, label: 'Certifications', weight: 15, ratio: certRatio, isComplete: data.certifications.length > 0 },
    { step: 7, label: 'Factory Facilities', weight: 8, ratio: facRatio, isComplete: activeFacilities > 0 },
    { step: 8, label: 'Management Info', weight: 7, ratio: mgmtRatio, isComplete: filledManagers >= 1 },
    { step: 9, label: 'Documents & Gallery', weight: 10, ratio: docRatio, isComplete: d.tradeLicense.length > 0 || d.factoryImages.length > 0 },
  ];

  return specs.map((s) => ({
    step: s.step,
    label: s.label,
    weight: s.weight,
    earned: Math.round(s.weight * s.ratio),
    percentage: Math.round(s.ratio * 100),
    isComplete: s.isComplete,
  }));
}

export function calculateSupplierCompletion(data: SupplierRegistrationData): number {
  const breakdown = getSupplierStepCompletion(data);
  const total = breakdown.reduce((sum, item) => sum + item.earned, 0);
  return Math.min(100, total);
}

export function getSupplierCertExpiryBadge(expiryDate?: string): {
  label: string;
  className: string;
} {
  if (!expiryDate) {
    return { label: 'No expiry set', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) {
    return { label: 'Invalid date', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
  const daysLeft = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) {
    return { label: 'Expired', className: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (daysLeft <= 60) {
    return { label: `Expiring in ${daysLeft}d`, className: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  return { label: 'Valid Term', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAdminStatusStyle(status: SupplierAdminStatus): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  description: string;
} {
  switch (status) {
    case 'Verified':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        border: 'border-emerald-200',
        dot: 'bg-emerald-500',
        description: 'Authorized LinkRMG compliance team has verified this supplier profile.',
      };
    case 'Pending Review':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        border: 'border-amber-200',
        dot: 'bg-amber-500',
        description: 'Submitted and awaiting authorization from a LinkRMG compliance admin. Uploaded certificates are not verified yet.',
      };
    case 'Rejected':
      return {
        bg: 'bg-rose-50',
        text: 'text-rose-800',
        border: 'border-rose-200',
        dot: 'bg-rose-500',
        description: 'Changes required before approval. Review admin remarks below and resubmit.',
      };
    default:
      return {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        border: 'border-slate-200',
        dot: 'bg-slate-400',
        description: 'Draft in progress. Complete required fields and submit for LinkRMG admin verification.',
      };
  }
}
