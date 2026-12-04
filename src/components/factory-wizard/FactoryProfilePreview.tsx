import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Factory, FactoryGalleryItem } from '../../types';
import { ComplianceScoreBadge, VerificationBadge } from '../common/Badge';
import { formatDate } from '../../lib/utils';

interface FactoryProfilePreviewProps {
  factory: Factory;
  isPublicBuyerView?: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onSendInquiry?: () => void;
  onRequestRfq?: () => void;
  onCopyLink?: () => void;
  copied?: boolean;
}

export const FactoryProfilePreview: React.FC<FactoryProfilePreviewProps> = ({
  factory,
  isPublicBuyerView = true,
  isSaved = false,
  onToggleSave,
  onSendInquiry,
  onRequestRfq,
  onCopyLink,
  copied = false,
}) => {
  const [selectedGalleryCategory, setSelectedGalleryCategory] = useState<string>('All');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const visibleCertifications = useMemo(() => {
    if (!isPublicBuyerView) return factory.certifications;
    return factory.certifications.filter((c) => c.verificationStatus === 'verified');
  }, [factory.certifications, isPublicBuyerView]);

  const galleryItems: FactoryGalleryItem[] = useMemo(() => {
    if (factory.gallery && factory.gallery.length > 0) return factory.gallery;
    return (factory.images || []).map((url, idx) => ({
      id: `img-${idx}`,
      factoryId: factory.id,
      category: 'Production Floor',
      imageUrl: url,
      caption: `${factory.name} Facility ${idx + 1}`,
      isFeatured: idx === 0,
      isCover: url === factory.coverImage,
      sortOrder: idx,
    }));
  }, [factory.gallery, factory.images, factory.id, factory.name, factory.coverImage]);

  const galleryCategories = useMemo(() => {
    const cats = Array.from(new Set(galleryItems.map((g) => g.category)));
    return ['All', ...cats];
  }, [galleryItems]);

  const filteredGallery = useMemo(() => {
    if (selectedGalleryCategory === 'All') return galleryItems;
    return galleryItems.filter((g) => g.category === selectedGalleryCategory);
  }, [galleryItems, selectedGalleryCategory]);

  const totalMonthlyCapacity = factory.capabilities.reduce((sum, c) => sum + c.monthlyCapacity, 0);
  const totalMachines = factory.machinery.reduce((sum, m) => sum + m.quantity, 0);

  const capacityChartData = factory.capabilities.map((c) => ({
    name: c.productCategory.length > 18 ? `${c.productCategory.substring(0, 16)}...` : c.productCategory,
    capacity: c.monthlyCapacity,
    unit: c.capacityUnit,
  }));

  const locationSummary = [factory.upazila || factory.industrialArea, factory.district, factory.division, 'Bangladesh']
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-8">
      {/* Cover Banner */}
      <div className="relative h-72 sm:h-96 bg-gray-900 rounded-3xl overflow-hidden shadow-md">
        <img
          src={
            factory.coverImage ||
            'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80'
          }
          alt={factory.name}
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

        <div className="absolute bottom-6 left-6 right-6 text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex items-start gap-4">
              {factory.logoUrl ? (
                <img
                  src={factory.logoUrl}
                  alt={`${factory.name} logo`}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/80 bg-white shrink-0 shadow-lg"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-rmg-800 border-2 border-white/40 flex items-center justify-center shrink-0">
                  <Building2 className="w-8 h-8 text-lime-accent" />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <VerificationBadge status={factory.verificationStatus} />
                  <ComplianceScoreBadge
                    score={factory.complianceScore}
                    className="bg-white/20 text-white border-white/30"
                  />
                  <span className="text-xs bg-white/15 backdrop-blur-md px-2.5 py-0.5 rounded-full font-medium">
                    Est. {factory.yearEstablished}
                  </span>
                  {factory.factoryType && (
                    <span className="text-xs bg-emerald-500/25 backdrop-blur-md px-2.5 py-0.5 rounded-full font-medium">
                      {factory.factoryType}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                  {factory.name || 'Untitled Factory Profile'}
                </h1>
                {factory.tagline && (
                  <p className="text-sm text-gray-200 mt-1 max-w-2xl font-medium">{factory.tagline}</p>
                )}
                <div className="flex items-center gap-1.5 text-xs text-gray-200 mt-1.5">
                  <MapPin className="w-3.5 h-3.5 text-lime-accent" />
                  <span>{locationSummary}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onCopyLink && (
                <button
                  type="button"
                  onClick={onCopyLink}
                  className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold transition-colors"
                  title="Share Factory Profile"
                >
                  {copied ? <CheckCircle2 className="w-4 h-4 text-lime-accent" /> : <Share2 className="w-4 h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={onSendInquiry}
                className="px-4 py-2.5 rounded-xl bg-white text-gray-900 hover:bg-gray-100 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5 text-rmg-800" />
                <span>Send Inquiry</span>
              </button>

              <button
                type="button"
                onClick={onRequestRfq}
                className="px-4 py-2.5 rounded-xl bg-lime-accent text-rmg-950 hover:bg-lime-soft font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Request Quotation</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Overview */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-2">
                Company Overview &amp; Manufacturing Focus
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {factory.description || 'No factory overview description provided yet.'}
              </p>
            </div>

            {factory.manufacturingTypes.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Specialized Product Sectors
                </h3>
                <div className="flex flex-wrap gap-2">
                  {factory.manufacturingTypes.map((t) => (
                    <span
                      key={t}
                      className="px-3 py-1 rounded-xl text-xs font-semibold bg-rmg-50 text-rmg-900 border border-rmg-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {factory.exportCountries && factory.exportCountries.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Main Export Markets
                </h3>
                <div className="flex flex-wrap gap-2">
                  {factory.exportCountries.map((country) => (
                    <span
                      key={country}
                      className="px-3 py-1 rounded-xl text-xs font-semibold bg-sky-50 text-sky-900 border border-sky-200"
                    >
                      {country}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
              <div className="bg-surface-muted p-3.5 rounded-xl">
                <span className="block text-[10px] text-gray-500 uppercase font-bold">Total Employees</span>
                <strong className="text-base font-extrabold text-gray-900">
                  {factory.totalWorkers.toLocaleString()}
                </strong>
              </div>
              <div className="bg-surface-muted p-3.5 rounded-xl">
                <span className="block text-[10px] text-gray-500 uppercase font-bold">Monthly Capacity</span>
                <strong className="text-base font-extrabold text-gray-900">
                  {(totalMonthlyCapacity / 1000).toFixed(0)}k pcs
                </strong>
              </div>
              <div className="bg-surface-muted p-3.5 rounded-xl">
                <span className="block text-[10px] text-gray-500 uppercase font-bold">Machinery Units</span>
                <strong className="text-base font-extrabold text-gray-900">{totalMachines} units</strong>
              </div>
              <div className="bg-surface-muted p-3.5 rounded-xl">
                <span className="block text-[10px] text-gray-500 uppercase font-bold">
                  {factory.productionLines ? 'Production Lines' : 'Profile Updated'}
                </span>
                <strong className="text-sm font-bold text-gray-800">
                  {factory.productionLines ? `${factory.productionLines} lines` : formatDate(factory.updatedAt)}
                </strong>
              </div>
            </div>
          </div>

          {/* Production Capabilities */}
          {factory.capabilities.length > 0 && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                    Production Capabilities &amp; Lead Times
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Monthly output, minimum orders, lines assigned, and fulfillment windows.
                  </p>
                </div>
                <span className="text-xs font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
                  Total: {totalMonthlyCapacity.toLocaleString()} pcs / month
                </span>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={capacityChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `${val / 1000}k`} />
                    <Tooltip
                      formatter={(value: any) => [`${Number(value).toLocaleString()} / mo`, 'Capacity']}
                      contentStyle={{
                        backgroundColor: '#fff',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="capacity" fill="#176b50" radius={[8, 8, 0, 0]}>
                      {capacityChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#176b50' : '#123b2e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="p-3 font-bold text-gray-700">Product Category</th>
                      <th className="p-3 font-bold text-gray-700">Monthly Capacity</th>
                      <th className="p-3 font-bold text-gray-700">MOQ</th>
                      <th className="p-3 font-bold text-gray-700">Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {factory.capabilities.map((cap) => (
                      <tr key={cap.id} className="hover:bg-gray-50">
                        <td className="p-3 font-semibold text-gray-900">
                          {cap.productCategory}
                          {cap.sectorType && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-rmg-50 text-rmg-800 text-[10px] font-bold">
                              {cap.sectorType}
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-bold text-rmg-800">
                          {cap.monthlyCapacity.toLocaleString()} {cap.capacityUnit}
                        </td>
                        <td className="p-3 text-gray-700">{cap.minimumOrderQuantity.toLocaleString()} pcs</td>
                        <td className="p-3 text-gray-600">{cap.leadTimeDays} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Machinery & Infrastructure */}
          {(factory.machinery.length > 0 || factory.infrastructure) && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-5">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-rmg-800" />
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Machinery &amp; Facility Infrastructure
                </h2>
              </div>

              {factory.machinery.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {factory.machinery.map((m) => (
                    <div key={m.id} className="p-4 rounded-xl border border-gray-200 bg-surface-muted/60 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-sm text-gray-900 block">{m.machineType}</span>
                          {m.category && (
                            <span className="text-[10px] font-bold text-gray-500 uppercase">{m.category}</span>
                          )}
                        </div>
                        <span className="font-bold text-xs bg-rmg-100 text-rmg-900 px-2.5 py-0.5 rounded-full shrink-0">
                          {m.quantity} Units
                        </span>
                      </div>
                      {(m.brandModel || m.brand || m.model) && (
                        <div className="text-xs text-rmg-700 font-medium">
                          Model: {m.brandModel || [m.brand, m.model].filter(Boolean).join(' ')}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-3 text-[11px] text-gray-500">
                        <span>Status: {m.operationalStatus}</span>
                        {m.countryOfOrigin && <span>Origin: {m.countryOfOrigin}</span>}
                        {m.installationYear && <span>Installed: {m.installationYear}</span>}
                      </div>
                      {m.photoUrl && (
                        <img
                          src={m.photoUrl}
                          alt={m.machineType}
                          className="w-full h-28 object-cover rounded-lg border border-gray-200 mt-2"
                        />
                      )}
                      {(m.description || m.notes) && (
                        <div className="text-[11px] text-gray-600 italic">{m.description || m.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {factory.infrastructure && (
                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-emerald-700" />
                    <span>Facility Infrastructure &amp; Worker Safety</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {factory.infrastructure.floorAreaSqft && (
                      <div className="p-2.5 rounded-xl bg-surface-muted border border-gray-200">
                        <span className="text-[10px] text-gray-500 block font-bold uppercase">Floor Area</span>
                        <strong>{factory.infrastructure.floorAreaSqft.toLocaleString()} sq.ft</strong>
                      </div>
                    )}
                    {factory.infrastructure.fireSafetySystem && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ Fire Safety System
                      </div>
                    )}
                    {factory.infrastructure.etpFacility && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ ETP / Water Treatment
                      </div>
                    )}
                    {factory.infrastructure.generatorBackup && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ Power Backup / Generator
                      </div>
                    )}
                    {factory.infrastructure.warehouseFacilities && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ Warehouse Facilities
                      </div>
                    )}
                    {factory.infrastructure.medicalFacilities && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ Medical Facility
                      </div>
                    )}
                    {factory.infrastructure.canteenFacilities && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold">
                        ✓ Worker Canteen
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Certifications */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-700" />
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Compliance Certifications &amp; Audits
                </h2>
              </div>
              {isPublicBuyerView && (
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Showing Admin-Approved Certifications Only
                </span>
              )}
            </div>

            {visibleCertifications.length === 0 ? (
              <div className="p-6 rounded-xl bg-surface-muted border border-gray-200 text-xs text-gray-500">
                {isPublicBuyerView
                  ? 'No admin-verified certifications are currently published for this factory.'
                  : 'No certifications added yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {visibleCertifications.map((cert) => (
                  <div key={cert.id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-extrabold text-sm text-emerald-900">
                        {cert.certificationName || cert.certificationType}
                      </span>
                      <VerificationBadge status={cert.verificationStatus} size="sm" />
                    </div>
                    <div className="text-xs text-gray-700">
                      <strong>Auditing Body:</strong> {cert.issuer}
                    </div>
                    {cert.certificateNumber && (
                      <div className="text-[11px] text-gray-600">Certificate #: {cert.certificateNumber}</div>
                    )}
                    <div className="flex items-center gap-4 text-[11px] text-gray-500">
                      <span>Issued: {formatDate(cert.issueDate)}</span>
                      <span>Expires: {formatDate(cert.expiryDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Categorized Gallery */}
          {galleryItems.length > 0 && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Factory Floor &amp; Facility Gallery ({galleryItems.length})
                </h2>

                <div className="flex flex-wrap gap-1.5">
                  {galleryCategories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setSelectedGalleryCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                        selectedGalleryCategory === cat
                          ? 'bg-rmg-900 text-white'
                          : 'bg-surface-muted text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredGallery.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setLightboxImage(item.imageUrl)}
                    className="relative h-44 rounded-xl overflow-hidden bg-gray-100 group text-left"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.caption || item.category}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 to-transparent text-white">
                      <span className="text-[10px] font-bold block text-lime-accent">{item.category}</span>
                      {item.caption && <span className="text-[11px] line-clamp-1">{item.caption}</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-5 sticky top-24">
            <h3 className="font-bold text-base text-gray-900">Initiate Business Connection</h3>

            <div className="space-y-3">
              <button
                type="button"
                onClick={onSendInquiry}
                className="w-full py-3 px-4 bg-rmg-900 hover:bg-rmg-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Send className="w-4 h-4 text-lime-accent" />
                <span>Send Direct Inquiry</span>
              </button>

              <button
                type="button"
                onClick={onRequestRfq}
                className="w-full py-3 px-4 bg-lime-accent hover:bg-lime-soft text-rmg-950 font-extrabold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <FileText className="w-4 h-4" />
                <span>Request RFQ Quotation</span>
              </button>

              {onToggleSave && (
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                    isSaved
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>{isSaved ? '♥ Saved in Your Shortlist' : '♡ Save to Shortlist'}</span>
                </button>
              )}
            </div>

            {/* Public Media Downloads */}
            {(factory.introVideoUrl || factory.profilePdfUrl || factory.brochureUrl) && (
              <div className="pt-4 border-t border-gray-100 space-y-2 text-xs">
                <div className="font-bold text-gray-900 uppercase tracking-wider text-[10px]">
                  Media &amp; Company Profile
                </div>
                {factory.introVideoUrl && (
                  <a
                    href={factory.introVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3 py-2 rounded-xl bg-surface-muted border border-gray-200 hover:border-rmg-700 flex items-center justify-between font-semibold text-gray-800"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-rmg-800" />
                      Watch Factory Video Tour
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {factory.profilePdfUrl && (
                  <a
                    href={factory.profilePdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3 py-2 rounded-xl bg-surface-muted border border-gray-200 hover:border-rmg-700 flex items-center justify-between font-semibold text-gray-800"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-rmg-800" />
                      Factory Profile PDF
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {factory.brochureUrl && (
                  <a
                    href={factory.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3 py-2 rounded-xl bg-surface-muted border border-gray-200 hover:border-rmg-700 flex items-center justify-between font-semibold text-gray-800"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-rmg-800" />
                      Company Brochure
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Contact Info */}
            <div className="pt-4 border-t border-gray-100 space-y-3 text-xs text-gray-600">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-rmg-800 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-gray-900">Factory Address</strong>
                  <span>{factory.address}, {locationSummary}</span>
                  {factory.googleMapsUrl && (
                    <a
                      href={factory.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-rmg-800 font-semibold underline mt-0.5"
                    >
                      Open in Google Maps →
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-rmg-800 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-gray-900">Direct Inquiries</strong>
                  <span className="text-rmg-800 font-medium">{factory.contactEmail}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-rmg-800 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-gray-900">Trade Desk Phone</strong>
                  <span>{factory.contactPhone}</span>
                </div>
              </div>

              {factory.website && (
                <div className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-rmg-800 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-gray-900">Official Website</strong>
                    <a
                      href={factory.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-rmg-800 underline"
                    >
                      {factory.website.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3.5 bg-surface-muted rounded-xl border border-gray-200 text-[11px] text-gray-500 leading-normal space-y-1">
              <div className="flex items-center gap-1.5 text-gray-800 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Platform Verification Notice</span>
              </div>
              <p>
                Only LinkRMG-approved public credentials and verified certifications are shown to international buyers. Private legal documents remain encrypted in the compliance vault.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-6 right-6 p-2 rounded-full bg-white/20 text-white hover:bg-white/30"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Gallery preview"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
