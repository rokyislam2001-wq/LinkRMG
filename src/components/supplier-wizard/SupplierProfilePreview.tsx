import React, { useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  SupplierRegistrationData,
  UploadedAsset,
} from '../../types/supplierRegistration';
import {
  FACILITY_OPTIONS,
  getAdminStatusStyle,
  getSupplierCertExpiryBadge,
} from '../../lib/supplierRegistrationConstants';
import { cn } from '../../lib/utils';

interface SupplierProfilePreviewProps {
  data: SupplierRegistrationData;
  onPreviewAsset?: (asset: UploadedAsset) => void;
  showPrivateDocs?: boolean;
}

export const SupplierProfilePreview: React.FC<SupplierProfilePreviewProps> = ({
  data,
  onPreviewAsset,
  showPrivateDocs = true,
}) => {
  const {
    companyInfo,
    locationInfo,
    businessDetails,
    productionCapacity,
    machinery,
    certifications,
    facilities,
    management,
    documentsGallery,
  } = data;

  const coverAsset =
    documentsGallery.factoryImages.find((i) => i.id === documentsGallery.coverImageId) ||
    documentsGallery.factoryImages[0];
  const heroImg =
    coverAsset?.url ||
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1400&q=80';

  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState(0);
  const statusStyle = getAdminStatusStyle(data.adminStatus);
  const activeFacilities = FACILITY_OPTIONS.filter((f) => facilities[f.key]?.available);
  const validMachines = machinery.filter((m) => m.machineName.trim());
  const filledManagers = management.filter((m) => m.name.trim());

  const legalDocs = [
    { label: 'Trade License', files: documentsGallery.tradeLicense },
    { label: 'ERC', files: documentsGallery.erc },
    { label: 'IRC', files: documentsGallery.irc },
    { label: 'Fire License', files: documentsGallery.fireLicense },
    { label: 'Environment Clearance', files: documentsGallery.environmentClearance },
    { label: 'Company Profile PDF', files: documentsGallery.companyProfilePdf },
    { label: 'Product Catalog', files: documentsGallery.productCatalog },
  ];

  return (
    <div className="space-y-6 text-gray-900">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-rmg-950 text-white shadow-xl border border-rmg-800">
        <div className="h-44 sm:h-52 relative overflow-hidden">
          <img
            src={heroImg}
            alt={companyInfo.companyName || 'Supplier Factory'}
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-rmg-950 via-rmg-950/65 to-transparent" />
          <div className="absolute top-4 right-4 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'px-3 py-1 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 backdrop-blur-md bg-white/95',
                statusStyle.text,
                statusStyle.border
              )}
            >
              <span className={cn('w-2 h-2 rounded-full', statusStyle.dot)} />
              {data.adminStatus}
            </span>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-12 relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center overflow-hidden shrink-0">
              {companyInfo.logo?.url ? (
                <img
                  src={companyInfo.logo.url}
                  alt="Logo"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <Building2 className="w-9 h-9 text-emerald-700" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-lime-accent bg-white/10 px-2.5 py-0.5 rounded-full">
                  {companyInfo.businessType || 'RMG Supplier'}
                </span>
                {companyInfo.establishedYear && (
                  <span className="text-[11px] text-emerald-200 font-medium">
                    Est. {companyInfo.establishedYear}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {companyInfo.companyName || 'Your Company Name'}
              </h2>
              <p className="text-xs text-emerald-100/85 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-lime-accent" />
                  {[locationInfo.upazila, locationInfo.district, locationInfo.division, 'Bangladesh']
                    .filter(Boolean)
                    .join(', ')}
                </span>
                {companyInfo.factoryName && <span>• {companyInfo.factoryName}</span>}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {companyInfo.companyWebsite && (
              <a
                href={companyInfo.companyWebsite}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Website</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <span className="px-3.5 py-2 rounded-xl bg-lime-accent text-rmg-950 text-xs font-extrabold">
              {businessDetails.oemOdmCapability}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Capacity Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">
            Monthly Capacity
          </span>
          <div className="text-lg sm:text-xl font-black text-emerald-800 mt-1 tabular-nums">
            {productionCapacity.monthlyCapacity
              ? `${Number(productionCapacity.monthlyCapacity).toLocaleString()} ${productionCapacity.monthlyUnit}`
              : '—'}
          </div>
          <span className="text-[11px] text-gray-500">
            Annual:{' '}
            {productionCapacity.annualCapacity
              ? Number(productionCapacity.annualCapacity).toLocaleString()
              : '—'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">
            Total Employees
          </span>
          <div className="text-lg sm:text-xl font-black text-gray-900 mt-1 tabular-nums flex items-center gap-1.5">
            <Users className="w-4 h-4 text-emerald-600" />
            {productionCapacity.totalEmployees
              ? Number(productionCapacity.totalEmployees).toLocaleString()
              : '—'}
          </div>
          <span className="text-[11px] text-gray-500">
            {productionCapacity.workingShifts || '1'} shift(s) / day
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">
            Lines &amp; Floors
          </span>
          <div className="text-lg sm:text-xl font-black text-gray-900 mt-1 tabular-nums flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-emerald-600" />
            {productionCapacity.numberOfLines || '—'} Lines
          </div>
          <span className="text-[11px] text-gray-500">
            {productionCapacity.factoryFloors || '—'} floors •{' '}
            {productionCapacity.totalFactoryArea
              ? `${Number(productionCapacity.totalFactoryArea).toLocaleString()} ${productionCapacity.areaUnit}`
              : 'Area N/A'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">
            Minimum Order (MOQ)
          </span>
          <div className="text-lg sm:text-xl font-black text-emerald-800 mt-1 tabular-nums">
            {businessDetails.moq
              ? `${Number(businessDetails.moq).toLocaleString()} ${businessDetails.moqUnit}`
              : '—'}
          </div>
          <span className="text-[11px] text-gray-500">
            Lead time: {businessDetails.leadTimeDays || 'Negotiable'}
          </span>
        </div>
      </div>

      {/* Business Overview & Export Markets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-gray-200 space-y-4">
          <h3 className="text-sm font-extrabold text-gray-900">
            Manufacturing Categories &amp; Product Expertise
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {businessDetails.factoryCategories.length > 0 ? (
              businessDetails.factoryCategories.map((cat) => (
                <span
                  key={cat}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  {cat}
                </span>
              ))
            ) : (
              <span className="text-xs text-gray-400">No categories selected yet.</span>
            )}
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            {businessDetails.productDetails || 'No product description provided yet.'}
          </p>

          {businessDetails.productLines.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {businessDetails.productLines.map((pl) => (
                <div
                  key={pl.id}
                  className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs"
                >
                  <span className="font-bold text-gray-900 block">{pl.name}</span>
                  <span className="text-[11px] text-gray-500">{pl.description || pl.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-gray-200 space-y-4">
          <h3 className="text-sm font-extrabold text-gray-900">
            Export Markets &amp; Corporate Registry
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {businessDetails.exportMarkets.length > 0 ? (
              businessDetails.exportMarkets.map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
                >
                  {m}
                </span>
              ))
            ) : (
              <span className="text-xs text-gray-400">No export markets listed.</span>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">Ownership</span>
              <span className="font-semibold text-gray-900 text-right">{companyInfo.ownershipType || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">Trade License</span>
              <span className="font-semibold text-gray-900 text-right">{companyInfo.tradeLicenseNumber || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">TIN / BIN</span>
              <span className="font-semibold text-gray-900 text-right">
                {companyInfo.tinNumber || '—'} / {companyInfo.binNumber || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">Official Email</span>
              <span className="font-semibold text-emerald-700 text-right truncate">{companyInfo.officialEmail || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">Contact</span>
              <span className="font-semibold text-gray-900 text-right">{companyInfo.contactNumber || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Certifications & Compliance */}
      <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-700" />
            <span>Certifications &amp; Compliance ({certifications.length})</span>
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            <Lock className="w-3 h-3" />
            Verified only by LinkRMG Admin
          </span>
        </div>

        {certifications.length === 0 ? (
          <p className="text-xs text-gray-400">No certifications submitted.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {certifications.map((cert) => {
              const exp = getSupplierCertExpiryBadge(cert.expiryDate);
              const StatusIcon =
                cert.verificationStatus === 'Verified'
                  ? ShieldCheck
                  : cert.verificationStatus === 'Rejected'
                  ? XCircle
                  : Clock;

              return (
                <div
                  key={cert.id}
                  className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-extrabold text-rmg-950">{cert.categoryKey}</span>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1',
                        cert.verificationStatus === 'Verified'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : cert.verificationStatus === 'Rejected'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      )}
                    >
                      <StatusIcon className="w-3 h-3" />
                      {cert.verificationStatus}
                    </span>
                  </div>
                  <p className="font-semibold text-gray-800 leading-snug">
                    {cert.certificateName || cert.categoryKey}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    #{cert.certificateNumber || 'Pending ID'} • {cert.issuingOrganization || 'Issuer N/A'}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold border', exp.className)}>
                      {exp.label}
                    </span>
                    <div className="flex items-center gap-1">
                      {cert.pdfFile && onPreviewAsset && (
                        <button
                          type="button"
                          onClick={() => cert.pdfFile && onPreviewAsset(cert.pdfFile)}
                          className="text-[10px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                        >
                          <FileText className="w-3 h-3" /> PDF
                        </button>
                      )}
                      {cert.imageFile && onPreviewAsset && (
                        <button
                          type="button"
                          onClick={() => cert.imageFile && onPreviewAsset(cert.imageFile)}
                          className="text-[10px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5 ml-1"
                        >
                          <Eye className="w-3 h-3" /> Img
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Machinery & Facilities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-gray-200 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-700" />
            <span>Machinery Inventory ({validMachines.length})</span>
          </h3>
          {validMachines.length === 0 ? (
            <p className="text-xs text-gray-400">No machinery listed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 text-[10px] uppercase">
                    <th className="py-2 pr-3 font-bold">Machine</th>
                    <th className="py-2 pr-3 font-bold">Brand / Model</th>
                    <th className="py-2 pr-3 font-bold">Qty</th>
                    <th className="py-2 font-bold">Year</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {validMachines.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-3 font-semibold text-gray-900">{m.machineName}</td>
                      <td className="py-2.5 pr-3 text-gray-600">{[m.brand, m.model].filter(Boolean).join(' ') || '—'}</td>
                      <td className="py-2.5 pr-3 font-bold text-emerald-700">{m.quantity || '—'}</td>
                      <td className="py-2.5 text-gray-500">{m.installationYear || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-gray-200 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900">
            On-Site Facilities ({activeFacilities.length})
          </h3>
          {activeFacilities.length === 0 ? (
            <p className="text-xs text-gray-400">No facilities enabled.</p>
          ) : (
            <div className="space-y-2">
              {activeFacilities.map((f) => {
                const info = facilities[f.key];
                return (
                  <div
                    key={f.key}
                    className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-bold text-gray-900 truncate">{f.title}</span>
                    </div>
                    {info.capacityLabel && (
                      <span className="text-[11px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
                        {info.capacityLabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Factory Gallery */}
      {documentsGallery.factoryImages.length > 0 && (
        <div className="p-5 rounded-2xl bg-white border border-gray-200 space-y-4">
          <h3 className="text-sm font-extrabold text-gray-900">
            Interactive Factory Gallery ({documentsGallery.factoryImages.length})
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 rounded-2xl overflow-hidden bg-slate-100 border border-gray-200 h-64 sm:h-80">
              <img
                src={
                  documentsGallery.factoryImages[selectedGalleryIdx]?.url ||
                  documentsGallery.factoryImages[0]?.url
                }
                alt="Factory preview"
                className="w-full h-full object-cover cursor-pointer"
                onClick={() =>
                  onPreviewAsset?.(
                    documentsGallery.factoryImages[selectedGalleryIdx] ||
                      documentsGallery.factoryImages[0]
                  )
                }
              />
            </div>
            <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-2 gap-2 content-start">
              {documentsGallery.factoryImages.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedGalleryIdx(i)}
                  className={cn(
                    'rounded-xl overflow-hidden border-2 h-20 transition-all',
                    selectedGalleryIdx === i
                      ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  )}
                >
                  <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Management Contacts & Private Docs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-gray-200 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900">
            Management Directory ({filledManagers.length})
          </h3>
          {filledManagers.length === 0 ? (
            <p className="text-xs text-gray-400">No management contacts added.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filledManagers.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-emerald-700">
                      {m.roleTitle}
                    </span>
                    {m.isPrimary && (
                      <span className="text-[10px] font-bold bg-emerald-600 text-white px-1.5 py-0.5 rounded">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-gray-900">{m.name}</p>
                  {m.email && (
                    <p className="text-[11px] text-gray-600 flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 text-gray-400" /> {m.email}
                    </p>
                  )}
                  {m.phone && (
                    <p className="text-[11px] text-gray-600 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-gray-400" /> {m.phone}
                    </p>
                  )}
                  {m.whatsapp && (
                    <p className="text-[11px] text-emerald-700 flex items-center gap-1 font-medium">
                      <MessageCircle className="w-3 h-3" /> {m.whatsapp}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {showPrivateDocs && (
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-gray-200 space-y-3">
            <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-700" />
              <span>Submitted Documents Vault</span>
            </h3>
            <div className="space-y-2 text-xs">
              {legalDocs.map((doc) => (
                <div
                  key={doc.label}
                  className="p-2.5 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-gray-800">{doc.label}</span>
                  {doc.files.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onPreviewAsset?.(doc.files[0])}
                      className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{doc.files.length} file(s)</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-gray-400">Not uploaded</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
