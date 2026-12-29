import React, { useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  PresetCertificationCode,
  SupplierCertificationRecord,
  UploadedAsset,
} from '../../../types/supplierRegistration';
import {
  CERTIFICATION_CARDS,
  getSupplierCertExpiryBadge,
} from '../../../lib/supplierRegistrationConstants';
import { FileDropzone } from '../FileDropzone';
import { cn } from '../../../lib/utils';

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20';

interface StepCertificationsProps {
  certifications: SupplierCertificationRecord[];
  onChange: (next: SupplierCertificationRecord[]) => void;
  onPreview: (asset: UploadedAsset) => void;
  onNotify: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

export const StepCertifications: React.FC<StepCertificationsProps> = ({
  certifications,
  onChange,
  onPreview,
  onNotify,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [activeCardKey, setActiveCardKey] = useState<PresetCertificationCode | null>(null);

  const categories = [
    'All',
    'Social Compliance',
    'Environmental',
    'Organic & Recycled',
    'Quality',
    'Building & Green',
    'Custom',
  ];

  const visibleCards =
    filterCategory === 'All'
      ? CERTIFICATION_CARDS
      : CERTIFICATION_CARDS.filter((c) => c.category === filterCategory);

  const addCertificateFor = (categoryKey: PresetCertificationCode) => {
    const meta = CERTIFICATION_CARDS.find((c) => c.key === categoryKey);
    const isCustom = categoryKey === 'Other Certifications';
    const newCert: SupplierCertificationRecord = {
      id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoryKey,
      isCustom,
      certificateName: isCustom ? '' : meta?.fullName || categoryKey,
      certificateNumber: '',
      issuingOrganization: isCustom ? '' : meta?.defaultIssuer || '',
      issueDate: '',
      expiryDate: '',
      pdfFile: null,
      imageFile: null,
      // STRICT SECURITY INVARIANT: Uploaded certificates are NEVER automatically verified.
      verificationStatus: 'Pending Review',
    };
    onChange([newCert, ...certifications]);
    setActiveCardKey(categoryKey);
    onNotify(`Added ${isCustom ? 'custom certificate' : categoryKey} entry (Pending Admin Review).`, 'info');
  };

  const updateCert = (id: string, patch: Partial<SupplierCertificationRecord>) => {
    // Prevent client-side spoofing of verificationStatus
    const { verificationStatus: _ignored, verifiedBy: _vb, verifiedAt: _va, ...safePatch } = patch;
    onChange(
      certifications.map((c) =>
        c.id === id
          ? {
              ...c,
              ...safePatch,
              // Any edit to an uploaded certificate keeps or resets unverified records to Pending Review
              verificationStatus:
                c.verifiedBy && c.verificationStatus === 'Verified'
                  ? 'Verified'
                  : 'Pending Review',
            }
          : c
      )
    );
  };

  const removeCert = (id: string) => {
    onChange(certifications.filter((c) => c.id !== id));
    onNotify('Certification entry removed.', 'info');
  };

  return (
    <div className="space-y-6 animate-wizard-step">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Certifications &amp; Compliance
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Select your global certifications below to attach certificate numbers, validity dates, PDFs, and scan images.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => addCertificateFor('Other Certifications')}
          className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4 text-lime-accent" />
          <span>Add Custom Certificate</span>
        </button>
      </div>

      {/* Security Notice: Never Auto-Verified */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
          <Lock className="w-4 h-4" />
        </div>
        <div className="text-xs text-amber-950 leading-relaxed">
          <strong className="font-extrabold block">
            Verification Governance Policy
          </strong>
          All uploaded certificates default strictly to <span className="font-bold">Pending Review</span>. Only an authorized LinkRMG compliance administrator can verify certificates and approve your factory profile after audit review.
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-semibold transition-all',
              filterCategory === cat
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 15 Visual Certification Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {visibleCards.map((card) => {
          const matching = certifications.filter((c) => c.categoryKey === card.key);
          const count = matching.length;
          const isSelected = count > 0;
          const isFocused = activeCardKey === card.key;

          return (
            <div
              key={card.key}
              className={cn(
                'rounded-2xl border-2 p-4 transition-all duration-200 flex flex-col justify-between bg-white',
                isSelected
                  ? 'border-emerald-500 bg-emerald-50/30 shadow-md'
                  : 'border-gray-200 hover:border-emerald-300 hover:shadow-sm',
                isFocused && 'ring-2 ring-emerald-500/20'
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-extrabold border tracking-wide',
                      card.badgeColor
                    )}
                  >
                    {card.shortName}
                  </span>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                      <Check className="w-3 h-3" />
                      {count} Added
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-gray-400">
                      {card.category}
                    </span>
                  )}
                </div>

                <h3 className="text-xs font-extrabold text-gray-900 leading-snug">
                  {card.fullName}
                </h3>
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                  {card.summary}
                </p>
              </div>

              <div className="mt-3.5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-gray-400 truncate">
                  {card.defaultIssuer}
                </span>
                <button
                  type="button"
                  onClick={() => addCertificateFor(card.key)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors',
                    isSelected
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-gray-100 hover:bg-emerald-100 text-gray-800 hover:text-emerald-900'
                  )}
                >
                  <Plus className="w-3 h-3" />
                  <span>{isSelected ? 'Add Another' : 'Select'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Certificate Editors */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Submitted Certificates ({certifications.length})</span>
          </h3>
          {certifications.length > 0 && (
            <span className="text-[11px] font-semibold text-amber-700 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {certifications.filter((c) => c.verificationStatus === 'Pending Review').length} Pending Admin Review
            </span>
          )}
        </div>

        {certifications.length === 0 ? (
          <div className="p-10 rounded-2xl border-2 border-dashed border-gray-200 text-center bg-gray-50/50 space-y-2">
            <ShieldAlert className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-700">No certificates added yet</p>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Click any certification card above (ISO 9001, OEKO-TEX, GOTS, LEED, BSCI, etc.) or click &ldquo;Add Custom Certificate&rdquo; to attach documents.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {certifications.map((cert) => {
              const expiry = getSupplierCertExpiryBadge(cert.expiryDate);
              const StatusIcon =
                cert.verificationStatus === 'Verified'
                  ? ShieldCheck
                  : cert.verificationStatus === 'Rejected'
                  ? XCircle
                  : Clock;

              const statusClasses =
                cert.verificationStatus === 'Verified'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : cert.verificationStatus === 'Rejected'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';

              return (
                <div
                  key={cert.id}
                  className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm space-y-4"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-rmg-950 text-lime-accent text-[11px] font-extrabold">
                        {cert.categoryKey}
                      </span>
                      <span className={cn('px-2.5 py-1 rounded-full border text-[11px] font-bold inline-flex items-center gap-1', statusClasses)}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{cert.verificationStatus}</span>
                      </span>
                      <span className={cn('px-2.5 py-1 rounded-full border text-[10px] font-semibold', expiry.className)}>
                        {expiry.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCert(cert.id)}
                      className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {/* Metadata Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Certificate Name *
                      </label>
                      <input
                        type="text"
                        value={cert.certificateName}
                        onChange={(e) => updateCert(cert.id, { certificateName: e.target.value })}
                        placeholder="e.g. GOTS Scope Certificate v7.0"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Certificate Number *
                      </label>
                      <input
                        type="text"
                        value={cert.certificateNumber}
                        onChange={(e) => updateCert(cert.id, { certificateNumber: e.target.value })}
                        placeholder="e.g. CU849201-2026"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Issuing Organization *
                      </label>
                      <input
                        type="text"
                        value={cert.issuingOrganization}
                        onChange={(e) => updateCert(cert.id, { issuingOrganization: e.target.value })}
                        placeholder="e.g. Control Union / SGS / Intertek"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Issue Date
                      </label>
                      <input
                        type="date"
                        value={cert.issueDate}
                        onChange={(e) => updateCert(cert.id, { issueDate: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        value={cert.expiryDate}
                        onChange={(e) => updateCert(cert.id, { expiryDate: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Verification Status (Admin Locked)
                      </label>
                      <div className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600 flex items-center justify-between">
                        <span>{cert.verificationStatus}</span>
                        <Lock className="w-3.5 h-3.5 text-gray-400" />
                      </div>
                    </div>
                  </div>

                  {/* Uploads */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <FileDropzone
                      compact
                      title="Upload Certificate PDF"
                      subtitle="Official signed PDF • Max 10 MB"
                      accept="application/pdf,.pdf"
                      kind="pdf"
                      maxSizeMB={10}
                      files={cert.pdfFile ? [cert.pdfFile] : []}
                      onFilesChange={(next) => updateCert(cert.id, { pdfFile: next[0] || null })}
                      onPreview={onPreview}
                      onNotify={onNotify}
                    />

                    <FileDropzone
                      compact
                      title="Upload Certificate Image"
                      subtitle="High-res scan (JPG / PNG / WEBP) • Max 5 MB"
                      accept="image/png,image/jpeg,image/webp"
                      kind="image"
                      maxSizeMB={5}
                      files={cert.imageFile ? [cert.imageFile] : []}
                      onFilesChange={(next) => updateCert(cert.id, { imageFile: next[0] || null })}
                      onPreview={onPreview}
                      onNotify={onNotify}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
