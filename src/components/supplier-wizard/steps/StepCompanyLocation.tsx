import React from 'react';
import {
  Building2,
  Calendar,
  ExternalLink,
  FileBadge2,
  Globe,
  Hash,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  SupplierCompanyInfo,
  SupplierLocationInfo,
  UploadedAsset,
} from '../../../types/supplierRegistration';
import {
  BANGLADESH_DIVISIONS,
  BUSINESS_TYPES,
  OWNERSHIP_TYPES_SUPPLIER,
} from '../../../lib/supplierRegistrationConstants';
import { SearchableSelect } from '../SearchableSelect';
import { FileDropzone } from '../FileDropzone';

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 hover:border-emerald-300';

const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';

interface StepCompanyInfoProps {
  data: SupplierCompanyInfo;
  onChange: (patch: Partial<SupplierCompanyInfo>) => void;
  errors?: Record<string, string>;
  onPreview: (asset: UploadedAsset) => void;
  onNotify: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

export const StepCompanyInfo: React.FC<StepCompanyInfoProps> = ({
  data,
  onChange,
  errors = {},
  onPreview,
  onNotify,
}) => {
  const yearOptions = Array.from({ length: 77 }, (_, i) => String(2026 - i));

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex items-start gap-3.5 pb-5 border-b border-gray-100">
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            Company Information
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Provide your registered business identity, statutory tax numbers, and primary official contact channels.
          </p>
        </div>
      </div>

      {/* Company Logo Upload */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-white to-gray-50 border border-emerald-100">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
            {data.logo?.url ? (
              <img
                src={data.logo.url}
                alt="Company logo"
                className="w-full h-full object-contain p-1.5 cursor-pointer"
                onClick={() => data.logo && onPreview(data.logo)}
              />
            ) : (
              <Building2 className="w-8 h-8 text-emerald-300" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1.5">
              Company Logo (Optional)
            </h3>
            <FileDropzone
              compact
              title={data.logo ? 'Replace company logo' : 'Upload PNG / JPG / WEBP logo'}
              subtitle="Recommended square 400×400px • Max 3 MB"
              accept="image/png,image/jpeg,image/webp"
              kind="image"
              maxSizeMB={3}
              files={data.logo ? [data.logo] : []}
              onFilesChange={(next) => onChange({ logo: next[0] || null })}
              onPreview={onPreview}
              onNotify={onNotify}
            />
          </div>
        </div>
      </div>

      {/* Core Identity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label className={labelClass}>
            Company Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={data.companyName}
            onChange={(e) => onChange({ companyName: e.target.value })}
            placeholder="e.g. Emerald Crest Apparels & Textiles Ltd."
            className={`${inputClass} ${errors.companyName ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.companyName && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.companyName}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            Factory Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={data.factoryName}
            onChange={(e) => onChange({ factoryName: e.target.value })}
            placeholder="e.g. Emerald Crest Unit-2 (Gazipur Green Complex)"
            className={`${inputClass} ${errors.factoryName ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.factoryName && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.factoryName}</p>
          )}
        </div>

        <SearchableSelect
          label="Established Year"
          required
          placeholder="Search year..."
          options={yearOptions}
          value={data.establishedYear}
          onChange={(val) => onChange({ establishedYear: val })}
          error={errors.establishedYear}
        />

        <SearchableSelect
          label="Business Type"
          required
          placeholder="Select business type..."
          options={BUSINESS_TYPES}
          value={data.businessType}
          onChange={(val) => onChange({ businessType: val })}
          error={errors.businessType}
        />

        <div className="md:col-span-2">
          <SearchableSelect
            label="Ownership Type"
            required
            placeholder="Select ownership structure..."
            options={OWNERSHIP_TYPES_SUPPLIER}
            value={data.ownershipType}
            onChange={(val) => onChange({ ownershipType: val })}
            error={errors.ownershipType}
          />
        </div>
      </div>

      {/* Statutory & Tax Credentials */}
      <div className="p-5 rounded-2xl bg-slate-50/80 border border-gray-200 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h3 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider">
              Bangladesh Statutory Registration Numbers
            </h3>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
            Admin Verified
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1">
                <FileBadge2 className="w-3.5 h-3.5 text-emerald-600" />
                Trade License Number <span className="text-rose-500">*</span>
              </span>
            </label>
            <input
              type="text"
              value={data.tradeLicenseNumber}
              onChange={(e) => onChange({ tradeLicenseNumber: e.target.value })}
              placeholder="e.g. TRAD/DNCC/094821/2026"
              className={`${inputClass} ${errors.tradeLicenseNumber ? 'border-rose-400 bg-rose-50/30' : ''}`}
            />
            {errors.tradeLicenseNumber && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.tradeLicenseNumber}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-emerald-600" />
                TIN Number <span className="text-rose-500">*</span>
              </span>
            </label>
            <input
              type="text"
              value={data.tinNumber}
              onChange={(e) => onChange({ tinNumber: e.target.value })}
              placeholder="12-digit e-TIN"
              className={`${inputClass} ${errors.tinNumber ? 'border-rose-400 bg-rose-50/30' : ''}`}
            />
            {errors.tinNumber && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.tinNumber}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                BIN Number <span className="text-rose-500">*</span>
              </span>
            </label>
            <input
              type="text"
              value={data.binNumber}
              onChange={(e) => onChange({ binNumber: e.target.value })}
              placeholder="e.g. 003849201-0103"
              className={`${inputClass} ${errors.binNumber ? 'border-rose-400 bg-rose-50/30' : ''}`}
            />
            {errors.binNumber && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.binNumber}</p>
            )}
          </div>
        </div>
      </div>

      {/* Contact & Digital Presence */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              Company Website
            </span>
          </label>
          <input
            type="url"
            value={data.companyWebsite}
            onChange={(e) => onChange({ companyWebsite: e.target.value })}
            placeholder="https://yourcompany.com.bd"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-emerald-600" />
              Official Email <span className="text-rose-500">*</span>
            </span>
          </label>
          <input
            type="email"
            value={data.officialEmail}
            onChange={(e) => onChange({ officialEmail: e.target.value })}
            placeholder="export@company.com.bd"
            className={`${inputClass} ${errors.officialEmail ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.officialEmail && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.officialEmail}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              Contact Number <span className="text-rose-500">*</span>
            </span>
          </label>
          <input
            type="tel"
            value={data.contactNumber}
            onChange={(e) => onChange({ contactNumber: e.target.value })}
            placeholder="+880 1711-000000"
            className={`${inputClass} ${errors.contactNumber ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.contactNumber && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.contactNumber}</p>
          )}
        </div>
      </div>
    </div>
  );
};

interface StepFactoryLocationProps {
  data: SupplierLocationInfo;
  onChange: (patch: Partial<SupplierLocationInfo>) => void;
  errors?: Record<string, string>;
}

export const StepFactoryLocation: React.FC<StepFactoryLocationProps> = ({
  data,
  onChange,
  errors = {},
}) => {
  const divisions = Object.keys(BANGLADESH_DIVISIONS);
  const districts = data.division
    ? Object.keys(BANGLADESH_DIVISIONS[data.division] || {})
    : [];
  const upazilas =
    data.division && data.district
      ? BANGLADESH_DIVISIONS[data.division]?.[data.district] || []
      : [];

  const handleDivisionChange = (div: string) => {
    const nextDistricts = Object.keys(BANGLADESH_DIVISIONS[div] || {});
    const firstDist = nextDistricts[0] || '';
    const firstUpazila = BANGLADESH_DIVISIONS[div]?.[firstDist]?.[0] || '';
    onChange({ division: div, district: firstDist, upazila: firstUpazila });
  };

  const handleDistrictChange = (dist: string) => {
    const firstUpazila = BANGLADESH_DIVISIONS[data.division]?.[dist]?.[0] || '';
    onChange({ district: dist, upazila: firstUpazila });
  };

  const isValidMapsUrl =
    data.googleMapsLocation.trim().startsWith('http://') ||
    data.googleMapsLocation.trim().startsWith('https://');

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex items-start gap-3.5 pb-5 border-b border-gray-100">
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
          <MapPin className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
            Factory Location
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Help international buyers plan audits, inspections, and freight logistics with exact Bangladesh manufacturing coordinates.
          </p>
        </div>
      </div>

      {/* Administrative Hierarchy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <SearchableSelect
          label="Division"
          required
          placeholder="Select division..."
          options={divisions}
          value={data.division}
          onChange={handleDivisionChange}
          error={errors.division}
        />

        <SearchableSelect
          label="District"
          required
          placeholder="Select district..."
          options={districts}
          value={data.district}
          onChange={handleDistrictChange}
          disabled={!data.division}
          error={errors.district}
        />

        <SearchableSelect
          label="Upazila / Industrial Zone"
          required
          placeholder="Select upazila..."
          options={upazilas}
          value={data.upazila}
          onChange={(val) => onChange({ upazila: val })}
          disabled={!data.district}
          error={errors.upazila}
        />
      </div>

      {/* Addresses */}
      <div className="space-y-4">
        <div>
          <label className={labelClass}>
            Factory Address <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={2}
            value={data.factoryAddress}
            onChange={(e) => {
              const value = e.target.value;
              onChange({
                factoryAddress: value,
                ...(data.sameAsFactoryAddress ? { headOfficeAddress: value } : {}),
              });
            }}
            placeholder="Plot / Holding number, Road, Industrial Zone, Thana..."
            className={`${inputClass} resize-none ${errors.factoryAddress ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.factoryAddress && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.factoryAddress}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-gray-700">
              Head Office Address
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-emerald-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={data.sameAsFactoryAddress}
                onChange={(e) =>
                  onChange({
                    sameAsFactoryAddress: e.target.checked,
                    headOfficeAddress: e.target.checked
                      ? data.factoryAddress
                      : data.headOfficeAddress,
                  })
                }
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Same as factory address</span>
            </label>
          </div>
          <textarea
            rows={2}
            disabled={data.sameAsFactoryAddress}
            value={data.sameAsFactoryAddress ? data.factoryAddress : data.headOfficeAddress}
            onChange={(e) => onChange({ headOfficeAddress: e.target.value })}
            placeholder="Corporate headquarters address in Dhaka, Chattogram, etc."
            className={`${inputClass} resize-none disabled:bg-gray-50 disabled:text-gray-500`}
          />
        </div>
      </div>

      {/* Maps & Postal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="md:col-span-2">
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
              Google Maps Location (URL or GPS Coordinates)
            </span>
          </label>
          <input
            type="text"
            value={data.googleMapsLocation}
            onChange={(e) => onChange({ googleMapsLocation: e.target.value })}
            placeholder="https://maps.google.com/?q=24.0411,90.2442"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Postal Code <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={data.postalCode}
            onChange={(e) => onChange({ postalCode: e.target.value })}
            placeholder="e.g. 1751"
            maxLength={10}
            className={`${inputClass} ${errors.postalCode ? 'border-rose-400 bg-rose-50/30' : ''}`}
          />
          {errors.postalCode && (
            <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.postalCode}</p>
          )}
        </div>
      </div>

      {/* Location Summary Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-rmg-950 to-rmg-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 text-lime-accent flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              Verified Geographic Summary
            </p>
            <p className="text-sm font-bold mt-0.5">
              {[data.upazila, data.district, data.division, 'Bangladesh']
                .filter(Boolean)
                .join(', ')}
            </p>
            {data.factoryAddress && (
              <p className="text-xs text-emerald-100/80 mt-0.5">{data.factoryAddress}</p>
            )}
          </div>
        </div>

        {isValidMapsUrl && (
          <a
            href={data.googleMapsLocation}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-lime-accent text-rmg-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-lime-300 transition-colors shrink-0"
          >
            <span>Open Map Pin</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};
