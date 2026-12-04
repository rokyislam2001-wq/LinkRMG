import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  MapPin,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { Certification, Factory } from '../../types';
import {
  BANGLADESH_DIVISIONS,
  FACTORY_TYPES,
  MANUFACTURING_SECTORS,
  OWNERSHIP_TYPES,
  PRESET_CERTIFICATIONS,
  compressImageFile,
  getCertificationExpiryInfo,
  readPdfFileAsBase64,
} from '../../lib/factoryConstants';
import { VerificationBadge } from '../common/Badge';
import { ApiClient } from '../../lib/api';

interface BasicStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
  duplicateWarning: string | null;
  onUploadNotify: (msg: string, isError?: boolean) => void;
  currentUserId?: string;
}

export const WizardStepBasicInfo: React.FC<BasicStepProps> = ({
  factory,
  onChange,
  duplicateWarning,
  onUploadNotify,
  currentUserId,
}) => {
  const [logoUploading, setLogoUploading] = useState(false);

  const divisions = Object.keys(BANGLADESH_DIVISIONS);
  const currentDivision = factory.division && BANGLADESH_DIVISIONS[factory.division] ? factory.division : 'Dhaka';
  const districts = Object.keys(BANGLADESH_DIVISIONS[currentDivision] || {});
  const upazilas = BANGLADESH_DIVISIONS[currentDivision]?.[factory.district] || [];

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setLogoUploading(true);
    try {
      const compressed = await compressImageFile(file, 600, 0.85);
      let logoUrl = compressed.previewUrl;
      try {
        const uploaded = await ApiClient.uploadFile({
          filename: file.name,
          mimeType: compressed.mimeType,
          dataBase64: compressed.dataBase64,
          purpose: 'logo',
          isPrivate: false,
          factoryId: factory.id,
          userId: currentUserId,
        });
        logoUrl = uploaded.url;
      } catch {
        // fallback to compressed data URL when offline
      }
      onChange({ logoUrl });
      onUploadNotify('Factory logo uploaded and optimized.');
    } catch (err: any) {
      onUploadNotify(err?.message || 'Failed to upload logo.', true);
    } finally {
      setLogoUploading(false);
    }
  };

  const toggleSector = (sector: Factory['manufacturingTypes'][number]) => {
    const exists = factory.manufacturingTypes.includes(sector);
    const next = exists
      ? factory.manufacturingTypes.filter((s) => s !== sector)
      : [...factory.manufacturingTypes, sector];
    onChange({ manufacturingTypes: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">Factory Basic Information</h2>
        <p className="text-xs text-gray-500 mt-1">
          Provide your legal entity details, industrial zone location, and primary trade contacts.
        </p>
      </div>

      {duplicateWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="block font-bold">Possible Duplicate Factory Detected</strong>
            <span>{duplicateWarning}</span>
          </div>
        </div>
      )}

      {/* Logo Upload & Identity Row */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-white border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden shrink-0">
          {factory.logoUrl ? (
            <img src={factory.logoUrl} alt="Factory logo" className="w-full h-full object-cover" />
          ) : (
            <Building2 className="w-8 h-8 text-gray-300" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <div className="text-xs font-bold text-gray-800">Factory / Company Logo</div>
          <p className="text-[11px] text-gray-500">
            PNG, JPG, or WEBP up to 5 MB. Automatically optimized for directory cards.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3.5 py-2 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors">
              <Upload className="w-3.5 h-3.5 text-lime-accent" />
              <span>{logoUploading ? 'Uploading...' : factory.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleLogoUpload(e.target.files?.[0])}
              />
            </label>
            {factory.logoUrl && (
              <button
                type="button"
                onClick={() => onChange({ logoUrl: undefined })}
                className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:text-rose-600"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Identity & Legal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">Factory / Company Name *</label>
          <input
            type="text"
            required
            value={factory.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g. GreenThread Eco Apparel Ltd."
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none font-semibold"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Company Registration Number</label>
          <input
            type="text"
            value={factory.registrationNumber || ''}
            onChange={(e) => onChange({ registrationNumber: e.target.value })}
            placeholder="e.g. C-112490/2015 or BGMEA-5412"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Tagline / Headline</label>
          <input
            type="text"
            value={factory.tagline}
            onChange={(e) => onChange({ tagline: e.target.value })}
            placeholder="e.g. LEED Platinum Certified Sustainable Knitwear Manufacturer"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Established Year *</label>
          <input
            type="number"
            min={1950}
            max={new Date().getFullYear()}
            value={factory.yearEstablished}
            onChange={(e) => onChange({ yearEstablished: Number(e.target.value) })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Factory Ownership Type</label>
          <select
            value={factory.ownershipType || ''}
            onChange={(e) => onChange({ ownershipType: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          >
            <option value="">Select Ownership Type</option>
            {OWNERSHIP_TYPES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Factory Type</label>
          <select
            value={factory.factoryType || ''}
            onChange={(e) => onChange({ factoryType: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          >
            <option value="">Select Factory Type</option>
            {FACTORY_TYPES.map((ft) => (
              <option key={ft} value={ft}>{ft}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Total Employees *</label>
          <input
            type="number"
            min={1}
            value={factory.totalWorkers}
            onChange={(e) => onChange({ totalWorkers: Number(e.target.value) })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Factory Building Area (sq. ft)</label>
          <input
            type="number"
            min={0}
            value={factory.buildingAreaSqft || ''}
            onChange={(e) => onChange({ buildingAreaSqft: e.target.value ? Number(e.target.value) : undefined })}
            placeholder="e.g. 145000"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rmg-800 focus:outline-none"
          />
        </div>
      </div>

      {/* Manufacturing Sectors */}
      <div>
        <label className="block text-xs font-bold text-gray-700 mb-2">Primary Manufacturing Specializations *</label>
        <div className="flex flex-wrap gap-2">
          {MANUFACTURING_SECTORS.map((sec) => {
            const active = factory.manufacturingTypes.includes(sec);
            return (
              <button
                type="button"
                key={sec}
                onClick={() => toggleSector(sec)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-rmg-900 text-white border-rmg-900 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-rmg-600'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 text-lime-accent" />}
                <span>{sec}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">
          Factory Description * <span className="font-normal text-gray-400">(minimum 30 characters)</span>
        </label>
        <textarea
          rows={4}
          value={factory.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Describe your manufacturing capabilities, export experience, sustainability initiatives, and key strengths..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs leading-relaxed focus:ring-2 focus:ring-rmg-800 focus:outline-none"
        />
      </div>

      {/* Location */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-900 uppercase tracking-wider">
          <MapPin className="w-4 h-4 text-rmg-800" />
          <span>Factory Location (Bangladesh)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Division</label>
            <select
              value={currentDivision}
              onChange={(e) => {
                const div = e.target.value;
                const firstDistrict = Object.keys(BANGLADESH_DIVISIONS[div] || {})[0] || '';
                const firstUpazila = BANGLADESH_DIVISIONS[div]?.[firstDistrict]?.[0] || '';
                onChange({ division: div, district: firstDistrict, upazila: firstUpazila });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white"
            >
              {divisions.map((div) => (
                <option key={div} value={div}>{div}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">District *</label>
            <select
              value={factory.district}
              onChange={(e) => {
                const dist = e.target.value;
                const firstUpazila = BANGLADESH_DIVISIONS[currentDivision]?.[dist]?.[0] || '';
                onChange({ district: dist, upazila: firstUpazila });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white"
            >
              {districts.map((dist) => (
                <option key={dist} value={dist}>{dist}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Upazila / Industrial Zone</label>
            <select
              value={factory.upazila || ''}
              onChange={(e) => onChange({ upazila: e.target.value, industrialArea: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white"
            >
              <option value="">Select Upazila / Zone</option>
              {upazilas.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Full Factory Street Address *</label>
            <input
              type="text"
              value={factory.address}
              onChange={(e) => onChange({ address: e.target.value })}
              placeholder="Plot 45-52, Konabari Industrial Area"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Google Maps Location URL</label>
            <input
              type="url"
              value={factory.googleMapsUrl || ''}
              onChange={(e) => onChange({ googleMapsUrl: e.target.value })}
              placeholder="https://maps.google.com/?q=24.0012,90.3125"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white"
            />
          </div>
        </div>
      </div>

      {/* Contact & Authorized Person */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">Business Email *</label>
          <input
            type="email"
            required
            value={factory.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
            placeholder="sourcing@company.com.bd"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Contact Number / WhatsApp *</label>
          <input
            type="tel"
            required
            value={factory.contactPhone}
            onChange={(e) => onChange({ contactPhone: e.target.value })}
            placeholder="+880 1819-223344"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Authorized Person Name</label>
          <input
            type="text"
            value={factory.authorizedPersonName || ''}
            onChange={(e) => onChange({ authorizedPersonName: e.target.value })}
            placeholder="e.g. Zahid Rahman"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Designation</label>
          <input
            type="text"
            value={factory.authorizedPersonDesignation || ''}
            onChange={(e) => onChange({ authorizedPersonDesignation: e.target.value })}
            placeholder="e.g. Managing Director / Head of Merchandising"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-rmg-800" />
            <span>Official Website</span>
          </label>
          <input
            type="url"
            value={factory.website || ''}
            onChange={(e) => onChange({ website: e.target.value })}
            placeholder="https://yourfactory.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
          />
        </div>
      </div>
    </div>
  );
};

interface CertStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
  onUploadNotify: (msg: string, isError?: boolean) => void;
  currentUserId?: string;
}

export const WizardStepCertifications: React.FC<CertStepProps> = ({
  factory,
  onChange,
  onUploadNotify,
  currentUserId,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('BSCI');
  const [customCertName, setCustomCertName] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);

  const addCertification = () => {
    const name = useCustom ? customCertName.trim() : selectedPreset;
    if (!name) {
      onUploadNotify('Please enter or select a certification name.', true);
      return;
    }
    const newCert: Certification = {
      id: `cert-${Date.now()}`,
      factoryId: factory.id,
      certificationType: name,
      certificationName: name,
      isCustom: useCustom,
      certificateNumber: '',
      issuer: '',
      issueDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      verificationStatus: 'pending',
    };
    onChange({ certifications: [...factory.certifications, newCert] });
    if (useCustom) setCustomCertName('');
  };

  const updateCert = (id: string, patch: Partial<Certification>) => {
    onChange({
      certifications: factory.certifications.map((c) =>
        c.id === id ? { ...c, ...patch, verificationStatus: 'pending' } : c
      ),
    });
  };

  const removeCert = (id: string) => {
    onChange({ certifications: factory.certifications.filter((c) => c.id !== id) });
  };

  const handleCertFile = async (certId: string, file: File | undefined) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    try {
      if (isPdf) {
        const pdf = await readPdfFileAsBase64(file);
        let pdfUrl = pdf.dataBase64;
        let pdfFileId: string | undefined;
        try {
          const uploaded = await ApiClient.uploadFile({
            filename: file.name,
            mimeType: pdf.mimeType,
            dataBase64: pdf.dataBase64,
            purpose: 'cert_pdf',
            isPrivate: true,
            factoryId: factory.id,
            userId: currentUserId,
          });
          pdfFileId = uploaded.id;
          pdfUrl = ApiClient.getPrivateFileUrl(uploaded.id);
        } catch {
          // offline fallback
        }
        updateCert(certId, { pdfFileId, pdfUrl, documentPath: pdfUrl });
        onUploadNotify(`Uploaded certificate PDF "${file.name}". Marked pending admin verification.`);
      } else {
        const img = await compressImageFile(file, 1400, 0.85);
        let imageUrl = img.previewUrl;
        let imageFileId: string | undefined;
        try {
          const uploaded = await ApiClient.uploadFile({
            filename: file.name,
            mimeType: img.mimeType,
            dataBase64: img.dataBase64,
            purpose: 'cert_image',
            isPrivate: false,
            factoryId: factory.id,
            userId: currentUserId,
          });
          imageFileId = uploaded.id;
          imageUrl = uploaded.url;
        } catch {
          // offline fallback
        }
        updateCert(certId, { imageFileId, imageUrl });
        onUploadNotify(`Uploaded certificate image "${file.name}". Marked pending admin verification.`);
      }
    } catch (err: any) {
      onUploadNotify(err?.message || 'Certificate file upload failed.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Compliance & Certifications</h2>
          <p className="text-xs text-gray-500 mt-1">
            Add social, environmental, and safety certifications. Badges turn <strong>Verified</strong> only after admin desk approval.
          </p>
        </div>
      </div>

      {/* Quick Add Bar */}
      <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 font-bold text-rmg-900 cursor-pointer">
            <input
              type="radio"
              checked={!useCustom}
              onChange={() => setUseCustom(false)}
              className="text-rmg-800"
            />
            <span>Standard Certification</span>
          </label>
          <label className="inline-flex items-center gap-1.5 font-bold text-rmg-900 cursor-pointer">
            <input
              type="radio"
              checked={useCustom}
              onChange={() => setUseCustom(true)}
              className="text-rmg-800"
            />
            <span>Custom Certification</span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {!useCustom ? (
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-white font-semibold"
            >
              {PRESET_CERTIFICATIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={customCertName}
              onChange={(e) => setCustomCertName(e.target.value)}
              placeholder="Enter custom certification name (e.g. ZDHC Level 3, C-TPAT)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-white"
            />
          )}

          <button
            type="button"
            onClick={addCertification}
            className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4 text-lime-accent" />
            <span>Add Certification</span>
          </button>
        </div>
      </div>

      {/* Certification Cards */}
      {factory.certifications.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border-2 border-dashed border-gray-300 bg-surface-muted">
          <Award className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-gray-800">No certifications added yet</p>
          <p className="text-xs text-gray-500 mt-1">
            Add BSCI, SEDEX / SMETA, WRAP, OEKO-TEX, GOTS, LEED, or custom certifications above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {factory.certifications.map((cert) => {
            const expiryInfo = getCertificationExpiryInfo(cert.expiryDate);
            const certLabel = cert.certificationName || cert.certificationType;
            return (
              <div
                key={cert.id}
                className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-rmg-900">{certLabel}</span>
                    <VerificationBadge status={cert.verificationStatus} size="sm" />
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${expiryInfo.badgeClass}`}>
                      {expiryInfo.status}
                      {expiryInfo.daysLeft !== null && expiryInfo.daysLeft >= 0 && expiryInfo.daysLeft <= 60
                        ? ` (${expiryInfo.daysLeft}d left)`
                        : ''}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeCert(cert.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Remove certification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {cert.adminRemarks && (
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px]">
                    <strong>Admin Remark:</strong> {cert.adminRemarks}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Certification Name</label>
                    <input
                      type="text"
                      value={certLabel}
                      onChange={(e) =>
                        updateCert(cert.id, {
                          certificationType: e.target.value,
                          certificationName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Certificate Number</label>
                    <input
                      type="text"
                      value={cert.certificateNumber || ''}
                      onChange={(e) => updateCert(cert.id, { certificateNumber: e.target.value })}
                      placeholder="e.g. BSCI-BD-2026-9914"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Issuing Organization *</label>
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) => updateCert(cert.id, { issuer: e.target.value })}
                      placeholder="e.g. TÜV Rheinland / Control Union"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Issue Date</label>
                      <input
                        type="date"
                        value={cert.issueDate}
                        onChange={(e) => updateCert(cert.id, { issueDate: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-gray-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={cert.expiryDate}
                        onChange={(e) => updateCert(cert.id, { expiryDate: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-gray-200"
                      />
                    </div>
                  </div>
                </div>

                {/* Drag & drop PDF/Image upload zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTargetId(cert.id);
                  }}
                  onDragLeave={() => setDragTargetId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragTargetId(null);
                    handleCertFile(cert.id, e.dataTransfer.files?.[0]);
                  }}
                  className={`p-4 rounded-xl border-2 border-dashed transition-colors ${
                    dragTargetId === cert.id
                      ? 'border-emerald-600 bg-emerald-50'
                      : 'border-gray-200 bg-surface-muted'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-gray-800">Certificate PDF & Scan Image Upload</div>
                      <p className="text-[11px] text-gray-500">
                        Drag & drop a PDF (max 10 MB) or certificate scan image (PNG/JPG/WEBP, max 5 MB).
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-rmg-700 font-bold text-gray-800 cursor-pointer inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-rose-600" />
                        <span>Upload PDF</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => handleCertFile(cert.id, e.target.files?.[0])}
                        />
                      </label>
                      <label className="px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-rmg-700 font-bold text-gray-800 cursor-pointer inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleCertFile(cert.id, e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  </div>

                  {(cert.pdfUrl || cert.imageUrl) && (
                    <div className="mt-3 pt-3 border-t border-gray-200 flex flex-wrap items-center gap-3">
                      {cert.pdfUrl && (
                        <a
                          href={cert.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-semibold"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Preview Certificate PDF</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {cert.imageUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={cert.imageUrl}
                            alt={`${certLabel} preview`}
                            className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                          />
                          <a
                            href={cert.imageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-800 font-semibold hover:underline"
                          >
                            View Image
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Additional Notes</label>
                  <input
                    type="text"
                    value={cert.notes || ''}
                    onChange={(e) => updateCert(cert.id, { notes: e.target.value })}
                    placeholder="Audit scope, facility buildings covered, grade (e.g. Grade A)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
