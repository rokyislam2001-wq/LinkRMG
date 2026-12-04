import {
  DocumentType,
  Factory,
  GalleryCategory,
  ManufacturingType,
  ProductionSector,
} from '../types';

export const BANGLADESH_DIVISIONS: Record<string, Record<string, string[]>> = {
  Dhaka: {
    Dhaka: ['Savar', 'Ashulia', 'Dhamrai', 'Mirpur', 'Uttara', 'Tejgaon', 'Keraniganj', 'Dohar'],
    Gazipur: ['Gazipur Sadar', 'Kaliakoir', 'Sreepur', 'Kapasia', 'Kaliganj', 'Tongi / Konabari'],
    Narayanganj: ['Narayanganj Sadar', 'Rupganj', 'Sonargaon', 'Araihazar', 'Bandar', 'Kanchpur / Fatullah'],
    Narsingdi: ['Narsingdi Sadar', 'Madhabdi', 'Palash', 'Shibpur'],
    Tangail: ['Tangail Sadar', 'Mirzapur', 'Kalihati'],
    Manikganj: ['Manikganj Sadar', 'Saturia', 'Singair'],
  },
  Chattogram: {
    Chattogram: ['Chattogram EPZ (CEPZ)', 'Baizid Bostami', 'Nasirabad', 'Kalurghat', 'Sitakunda', 'Mirsharai', 'Karnaphuli (KEPZ)'],
    Cumilla: ['Cumilla EPZ', 'Cumilla Sadar', 'Chauddagram', 'Daudkandi'],
    Feni: ['Feni Sadar', 'Chhagalnaiya'],
  },
  Mymensingh: {
    Mymensingh: ['Bhaluka', 'Mymensingh Sadar', 'Trishal'],
    Jamalpur: ['Jamalpur Sadar', 'Melandaha'],
  },
  Rajshahi: {
    Rajshahi: ['Rajshahi Sadar', 'Paba'],
    Bogura: ['Bogura Sadar', 'Sherpur'],
    Sirajganj: ['Sirajganj Sadar', 'Belkuchi'],
    Pabna: ['Ishwardi EPZ', 'Pabna Sadar'],
  },
  Khulna: {
    Khulna: ['Khulna Sadar', 'Mongla EPZ', 'Dumuria'],
    Jashore: ['Jashore Sadar', 'Abhaynagar'],
  },
  Sylhet: {
    Sylhet: ['Sylhet Sadar', 'Golapganj'],
    Habiganj: ['Habiganj Sadar', 'Madhabpur', 'Shaistaganj'],
  },
  Rangpur: {
    Rangpur: ['Rangpur Sadar', 'Uttara EPZ (Nilphamari)'],
    Nilphamari: ['Saidpur', 'Nilphamari Sadar (Uttara EPZ)'],
  },
  Barishal: {
    Barishal: ['Barishal Sadar', 'Bakerganj'],
  },
};

export const OWNERSHIP_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'Partnership',
  'Sole Proprietorship',
  'Joint Venture / Foreign Owned (EPZ)',
];

export const FACTORY_TYPES = [
  '100% Export-Oriented Unit',
  'Vertical Composite (Spinning + Knitting/Weaving + Dyeing + Garments)',
  'Specialized Apparel Unit',
  'Washing, Dyeing & Finishing Unit',
  'Sub-Contracting / Partner Unit',
];

export const MANUFACTURING_SECTORS: ManufacturingType[] = [
  'Knitwear',
  'Woven',
  'Sweater',
  'Denim',
  'Outerwear',
  'Sportswear',
  'Activewear',
  'Lingerie & Undergarments',
  'Workwear & Uniforms',
  'Children & Babywear',
  'Home Textile',
];

export const PRODUCTION_SECTORS: ProductionSector[] = [
  'Knit',
  'Woven',
  'Sweater',
  'Denim',
  'Textile',
  'Dyeing',
  'Printing',
  'Embroidery',
];

export const PRESET_CERTIFICATIONS = [
  'BSCI',
  'SEDEX / SMETA',
  'WRAP',
  'OEKO-TEX Standard 100',
  'GOTS',
  'ISO 9001',
  'ISO 14001',
  'ISO 45001',
  'SA8000',
  'GRS',
  'RCS',
  'Accord / RSC Safety',
  'LEED Certified',
  'HIGG Index',
];

export const EXPORT_COUNTRY_OPTIONS = [
  'EU / Germany',
  'United Kingdom',
  'United States',
  'France',
  'Spain',
  'Sweden & Nordics',
  'Netherlands',
  'Canada',
  'Japan',
  'Australia',
  'UAE & Middle East',
];

export const MACHINE_CATEGORIES = [
  'Sewing',
  'Circular & Flat Knitting',
  'Cutting & CAD',
  'Dyeing & Washing',
  'Laser & Ozone Finishing',
  'Printing & Heat Transfer',
  'Embroidery',
  'Finishing & Ironing',
  'Testing & Quality Assurance',
];

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Factory Exterior',
  'Production Floor',
  'Sewing Section',
  'Cutting Section',
  'Finishing Section',
  'Quality Control',
  'Warehouse',
  'Machinery',
  'Office & Administration',
  'Worker Facilities',
  'Fire Safety',
  'Other Photos',
];

export const DOCUMENT_TYPES: DocumentType[] = [
  'Trade License',
  'Factory Registration Certificate',
  'Export Registration Certificate (ERC)',
  'Import Registration Certificate (IRC)',
  'Fire License',
  'Environmental Clearance Certificate',
  'Building Approval / Occupancy Documents',
  'Other Compliance Documents',
];

export const MAX_GALLERY_IMAGES = 24;
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_PDF_SIZE_MB = 10;

export function getCertificationExpiryInfo(expiryDate?: string): {
  status: 'Valid' | 'Expiring Soon' | 'Expired' | 'Unknown';
  daysLeft: number | null;
  badgeClass: string;
} {
  if (!expiryDate) {
    return { status: 'Unknown', daysLeft: null, badgeClass: 'bg-gray-100 text-gray-600 border-gray-200' };
  }
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) {
    return { status: 'Unknown', daysLeft: null, badgeClass: 'bg-gray-100 text-gray-600 border-gray-200' };
  }
  const now = new Date();
  const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { status: 'Expired', daysLeft: diffDays, badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' };
  }
  if (diffDays <= 60) {
    return { status: 'Expiring Soon', daysLeft: diffDays, badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  return { status: 'Valid', daysLeft: diffDays, badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
}

export function calculateProfileCompletion(f: Partial<Factory>): number {
  let score = 0;
  if (f.name && f.address && f.district) score += 10;
  if (f.description && f.description.trim().length >= 30) score += 8;
  if (f.contactEmail && f.contactPhone && (f.totalWorkers || 0) > 0) score += 7;
  if (Array.isArray(f.capabilities) && f.capabilities.length > 0) score += 20;
  if (Array.isArray(f.certifications) && f.certifications.length > 0) score += 20;
  if (Array.isArray(f.machinery) && f.machinery.length > 0) score += 10;
  if (
    f.infrastructure &&
    (f.infrastructure.floorAreaSqft ||
      f.infrastructure.fireSafetySystem ||
      f.infrastructure.etpFacility ||
      f.infrastructure.generatorBackup)
  ) {
    score += 5;
  }
  const hasGallery =
    (Array.isArray(f.gallery) && f.gallery.length > 0) ||
    (Array.isArray(f.images) && f.images.length > 0);
  if (hasGallery || f.coverImage) score += 7;
  if (f.logoUrl) score += 3;
  if (Array.isArray(f.documents) && f.documents.length > 0) score += 10;
  return Math.min(100, Math.round(score));
}

export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<{
  dataBase64: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  previewUrl: string;
}> {
  if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type.toLowerCase())) {
    throw new Error('Only PNG, JPG, and WEBP image files are supported.');
  }
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Image "${file.name}" exceeds the ${MAX_IMAGE_SIZE_MB} MB size limit.`);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataBase64: dataUrl,
      mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type,
      width,
      height,
      sizeBytes: file.size,
      previewUrl: dataUrl,
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const outMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
  const compressed = canvas.toDataURL(outMime, quality);
  const base64Len = compressed.split(',')[1]?.length || 0;
  const sizeBytes = Math.round((base64Len * 3) / 4);

  return {
    dataBase64: compressed,
    mimeType: outMime,
    width,
    height,
    sizeBytes,
    previewUrl: compressed,
  };
}

export async function readPdfFileAsBase64(file: File): Promise<{
  dataBase64: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error(`"${file.name}" must be a PDF document.`);
  }
  if (file.size > MAX_PDF_SIZE_MB * 1024 * 1024) {
    throw new Error(`PDF "${file.name}" exceeds the ${MAX_PDF_SIZE_MB} MB limit.`);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read PDF file.'));
    reader.readAsDataURL(file);
  });

  return {
    dataBase64: dataUrl,
    mimeType: 'application/pdf',
    sizeBytes: file.size,
  };
}
