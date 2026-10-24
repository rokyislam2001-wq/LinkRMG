import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { VerificationBadge, ComplianceScoreBadge } from '../components/common/Badge';
import { InquiryModal } from '../components/factory/InquiryModal';
import { RfqModal } from '../components/factory/RfqModal';
import { 
  Building2, 
  MapPin, 
  Mail, 
  Phone, 
  Globe, 
  Calendar, 
  Users, 
  Award, 
  Cpu, 
  Layers, 
  Send, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Share2, 
  ShieldCheck,
  Check,
  ArrowLeft
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { formatDate } from '../lib/utils';

export const FactoryDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { factories, toggleSaveFactory, savedFactoryIds } = useData();

  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isRfqOpen, setIsRfqOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const factory = factories.find(f => f.slug === slug) || factories[0];
  const isSaved = savedFactoryIds.includes(factory.id);

  if (!factory) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900">Factory not found</h2>
        <Link to="/factories" className="text-rmg-800 text-sm mt-2 inline-block font-semibold">
          ← Back to Factory Directory
        </Link>
      </div>
    );
  }

  const totalMonthlyCapacity = factory.capabilities.reduce((sum, c) => sum + c.monthlyCapacity, 0);
  const totalMachines = factory.machinery.reduce((sum, m) => sum + m.quantity, 0);

  // Prepare chart data for capacity breakdown
  const capacityChartData = factory.capabilities.map(c => ({
    name: c.productCategory.length > 18 ? c.productCategory.substring(0, 16) + '...' : c.productCategory,
    capacity: c.monthlyCapacity,
    unit: c.capacityUnit,
    moq: c.minimumOrderQuantity
  }));

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-surface-muted min-h-screen pb-20">
      
      {/* Cover Banner */}
      <div className="relative h-72 sm:h-96 bg-gray-900 overflow-hidden">
        <img 
          src={factory.coverImage} 
          alt={factory.name} 
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />

        {/* Back Link */}
        <div className="absolute top-6 left-6 z-10">
          <Link 
            to="/factories" 
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 backdrop-blur-md text-white text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Directory</span>
          </Link>
        </div>

        {/* Bottom Banner Info */}
        <div className="absolute bottom-6 left-0 right-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <VerificationBadge status={factory.verificationStatus} />
                <ComplianceScoreBadge score={factory.complianceScore} className="bg-white/20 text-white border-white/30" />
                <span className="text-xs bg-white/10 backdrop-blur-md px-2.5 py-0.5 rounded font-medium">
                  Est. {factory.yearEstablished}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                {factory.name}
              </h1>
              <p className="text-sm text-gray-200 mt-1 max-w-2xl font-medium">
                {factory.tagline}
              </p>
            </div>

            {/* Quick Action Buttons on Cover */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={handleCopyLink}
                className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold transition-colors"
                title="Share Factory Profile"
              >
                <Share2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsInquiryOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white text-gray-900 hover:bg-gray-100 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5 text-rmg-800" />
                <span>Send Inquiry</span>
              </button>

              <button
                onClick={() => setIsRfqOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-lime-accent text-rmg-950 hover:bg-lime-soft font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Request Quotation</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Factory Overview, Capabilities, Machinery, Certs */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Overview Card */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-2">
                  Company Overview & Manufacturing Focus
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {factory.description}
                </p>
              </div>

              {/* Manufacturing categories pills */}
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Specialized Product Sectors
                </h3>
                <div className="flex flex-wrap gap-2">
                  {factory.manufacturingTypes.map(t => (
                    <span key={t} className="px-3 py-1 rounded-xl text-xs font-semibold bg-rmg-50 text-rmg-900 border border-rmg-200">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Key Facility Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
                <div className="bg-surface-muted p-3.5 rounded-xl">
                  <span className="block text-[10px] text-gray-500 uppercase font-bold">Total Workers</span>
                  <strong className="text-base font-extrabold text-gray-900">{factory.totalWorkers.toLocaleString()}</strong>
                </div>
                <div className="bg-surface-muted p-3.5 rounded-xl">
                  <span className="block text-[10px] text-gray-500 uppercase font-bold">Monthly Capacity</span>
                  <strong className="text-base font-extrabold text-gray-900">{(totalMonthlyCapacity / 1000).toFixed(0)}k pcs</strong>
                </div>
                <div className="bg-surface-muted p-3.5 rounded-xl">
                  <span className="block text-[10px] text-gray-500 uppercase font-bold">Machinery Units</span>
                  <strong className="text-base font-extrabold text-gray-900">{totalMachines} units</strong>
                </div>
                <div className="bg-surface-muted p-3.5 rounded-xl">
                  <span className="block text-[10px] text-gray-500 uppercase font-bold">Profile Updated</span>
                  <strong className="text-xs font-bold text-gray-800">{formatDate(factory.updatedAt)}</strong>
                </div>
              </div>
            </div>

            {/* Production Capabilities & Capacity Chart */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                    Production Capabilities & Lead Times
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Declared line output, minimum orders, and seasonal fulfillment windows.
                  </p>
                </div>
                <span className="text-xs font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
                  Total: {totalMonthlyCapacity.toLocaleString()} pcs / month
                </span>
              </div>

              {/* Recharts Bar Chart */}
              <div className="h-64 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={capacityChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `${val / 1000}k`} />
                    <Tooltip 
                      formatter={(value: any) => [`${Number(value).toLocaleString()} pcs / mo`, 'Capacity']}
                      contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    />
                    <Bar dataKey="capacity" fill="#176b50" radius={[8, 8, 0, 0]}>
                      {capacityChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#176b50' : '#123b2e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Structured Capabilities Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="p-3 font-bold text-gray-700">Product Category</th>
                      <th className="p-3 font-bold text-gray-700">Monthly Capacity</th>
                      <th className="p-3 font-bold text-gray-700">Minimum Order (MOQ)</th>
                      <th className="p-3 font-bold text-gray-700">Std. Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {factory.capabilities.map(cap => (
                      <tr key={cap.id} className="hover:bg-gray-50">
                        <td className="p-3 font-semibold text-gray-900">{cap.productCategory}</td>
                        <td className="p-3 font-bold text-rmg-800">{cap.monthlyCapacity.toLocaleString()} {cap.capacityUnit}</td>
                        <td className="p-3 text-gray-700">{cap.minimumOrderQuantity.toLocaleString()} pcs</td>
                        <td className="p-3 text-gray-600">{cap.leadTimeDays} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Machinery Breakdown */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-rmg-800" />
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Machinery & Automation Inventory
                </h2>
              </div>
              <p className="text-xs text-gray-500">
                Transparent equipment inventory enables international technical teams to assess stitch precision and automation.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {factory.machinery.map(m => (
                  <div key={m.id} className="p-4 rounded-xl border border-gray-200 bg-surface-muted/50 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-gray-900">{m.machineType}</span>
                      <span className="font-bold text-xs bg-rmg-100 text-rmg-900 px-2.5 py-0.5 rounded-full">
                        {m.quantity} Units
                      </span>
                    </div>
                    {m.brandModel && (
                      <div className="text-xs text-rmg-700 font-medium">Model: {m.brandModel}</div>
                    )}
                    <div className="text-[11px] text-gray-500">Status: {m.operationalStatus}</div>
                    {m.notes && <div className="text-[11px] text-gray-600 italic mt-1">{m.notes}</div>}
                  </div>
                ))}
              </div>
            </div>

            {/* Certifications & Compliance Credentials */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-700" />
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Documented Certifications & Audits
                </h2>
              </div>
              <p className="text-xs text-gray-500">
                Independent verification records. Certificate documents have been reviewed for validity by platform administrators.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {factory.certifications.map(cert => (
                  <div key={cert.id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-extrabold text-sm text-emerald-900">{cert.certificationType}</span>
                      <VerificationBadge status={cert.verificationStatus} size="sm" />
                    </div>
                    <div className="text-xs text-gray-700">
                      <strong>Auditing Body:</strong> {cert.issuer}
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-gray-500">
                      <span>Issued: {formatDate(cert.issueDate)}</span>
                      <span>Expires: {formatDate(cert.expiryDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Factory Image Gallery */}
            {factory.images && factory.images.length > 0 && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">
                  Factory Floor & Facility Photography
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {factory.images.map((img, i) => (
                    <div key={i} className="h-44 rounded-xl overflow-hidden bg-gray-100 group">
                      <img 
                        src={img} 
                        alt={`${factory.name} photo ${i + 1}`} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Column: Business Contact Card & Sourcing Actions */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Action Card */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-5 sticky top-24">
              <h3 className="font-bold text-base text-gray-900">
                Initiate Business Connection
              </h3>

              <div className="space-y-3">
                <button
                  onClick={() => setIsInquiryOpen(true)}
                  className="w-full py-3 px-4 bg-rmg-900 hover:bg-rmg-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <Send className="w-4 h-4 text-lime-accent" />
                  <span>Send Direct Inquiry</span>
                </button>

                <button
                  onClick={() => setIsRfqOpen(true)}
                  className="w-full py-3 px-4 bg-lime-accent hover:bg-lime-soft text-rmg-950 font-extrabold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <FileText className="w-4 h-4" />
                  <span>Request RFQ Quotation</span>
                </button>

                <button
                  onClick={() => toggleSaveFactory(factory.id)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                    isSaved
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>{isSaved ? '♥ Saved in Your Shortlist' : '♡ Save to Shortlist'}</span>
                </button>
              </div>

              {/* Business Contact Details */}
              <div className="pt-4 border-t border-gray-100 space-y-3 text-xs text-gray-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-rmg-800 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-gray-900">Factory Address</strong>
                    <span>{factory.address}, {factory.district}, Bangladesh</span>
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
                      <a href={factory.website} target="_blank" rel="noopener noreferrer" className="text-rmg-800 underline">
                        {factory.website.replace('https://', '')}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Verification Guarantee Notice */}
              <div className="p-3.5 bg-surface-muted rounded-xl border border-gray-200 text-[11px] text-gray-500 leading-normal space-y-1">
                <div className="flex items-center gap-1.5 text-gray-800 font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Platform Verification Notice</span>
                </div>
                <p>
                  The verified badge certifies that business registration and third-party audit reports have been reviewed by Loomatrix. Always execute standard commercial contracts.
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Inquiry Modal */}
      <InquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        targetFactory={factory}
      />

      {/* RFQ Modal */}
      <RfqModal
        isOpen={isRfqOpen}
        onClose={() => setIsRfqOpen(false)}
        defaultProductType={factory.manufacturingTypes[0]}
        targetFactoryName={factory.name}
      />
    </div>
  );
};
