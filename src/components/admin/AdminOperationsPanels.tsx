import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileCheck2,
  KeyRound,
  Lock,
  QrCode,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  Factory,
  SiteSettings,
  Supplier,
  UserProfile,
  VerificationStatus,
} from '../../types';
import { hasPermission, isSuperAdmin } from '../../lib/rbac';
import { getCertificationExpiryInfo } from '../../lib/factoryConstants';
import { ApiClient } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { VerificationBadge } from '../common/Badge';
import { Modal } from '../common/Modal';
import { BuyerAdminRecord } from './AdminGovernancePanels';

// ============================================================================
// REGISTRATION REQUESTS QUEUE PANEL (UNIFIED + MODERATOR RECOMMENDATIONS)
// ============================================================================

interface RegistrationRequestsPanelProps {
  currentUser: UserProfile;
  factories: Factory[];
  suppliers: Supplier[];
  buyers: BuyerAdminRecord[];
  onApproveFactory: (fac: Factory) => void;
  onRejectFactory: (fac: Factory) => void;
  onReviewFactoryDocs: (facId: string) => void;
  onApproveSupplier: (sup: Supplier) => void;
  onRejectSupplier: (sup: Supplier) => void;
  onRefresh: () => Promise<void>;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const RegistrationRequestsPanel: React.FC<RegistrationRequestsPanelProps> = ({
  currentUser,
  factories,
  suppliers,
  buyers,
  onApproveFactory,
  onRejectFactory,
  onReviewFactoryDocs,
  onApproveSupplier,
  onRejectSupplier,
  onRefresh,
  onBanner,
}) => {
  const [kindFilter, setKindFilter] = useState<'all' | 'factory' | 'supplier' | 'buyer'>('all');
  const [recommendTarget, setRecommendTarget] = useState<{
    entityType: 'factory' | 'supplier' | 'buyer';
    entityId: string;
    name: string;
    existingNote?: string;
  } | null>(null);
  const [recAction, setRecAction] = useState<'approve' | 'reject'>('approve');
  const [recNote, setRecNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const canReviewDocs = hasPermission(currentUser, 'documents.review');
  const canApproveFac = hasPermission(currentUser, 'factories.approve');
  const canRejectFac = hasPermission(currentUser, 'factories.reject');
  const canApproveSup = hasPermission(currentUser, 'suppliers.approve');
  const canApproveBuyer = hasPermission(currentUser, 'buyers.approve');

  const queueItems = useMemo(() => {
    const items: Array<{
      id: string;
      entityType: 'factory' | 'supplier' | 'buyer';
      name: string;
      subtitle: string;
      status: VerificationStatus;
      recommendedAction?: 'approve' | 'reject' | null;
      recommendationNote?: string;
      recommendedBy?: string;
      createdAt: string;
      raw: any;
    }> = [];

    for (const f of factories) {
      if (['pending', 'submitted', 'under_review', 'needs_correction'].includes(f.verificationStatus)) {
        items.push({
          id: f.id,
          entityType: 'factory',
          name: f.name,
          subtitle: `Factory • ${f.district} • ${f.certifications.length} cert(s)`,
          status: f.verificationStatus,
          recommendedAction: f.recommendedAction,
          recommendationNote: f.recommendationNote,
          recommendedBy: f.recommendedBy,
          createdAt: f.updatedAt || f.createdAt,
          raw: f,
        });
      }
    }

    for (const s of suppliers) {
      if (['pending', 'under_review', 'needs_correction'].includes(s.verificationStatus)) {
        items.push({
          id: s.id,
          entityType: 'supplier',
          name: s.companyName,
          subtitle: `Supplier • ${s.category} • ${s.district}`,
          status: s.verificationStatus,
          recommendedAction: s.recommendedAction,
          recommendationNote: s.recommendationNote,
          recommendedBy: s.recommendedBy,
          createdAt: s.createdAt,
          raw: s,
        });
      }
    }

    for (const b of buyers) {
      const bStatus = b.buyerVerificationStatus || 'pending';
      if (['pending', 'under_review'].includes(bStatus)) {
        items.push({
          id: b.id,
          entityType: 'buyer',
          name: `${b.fullName} (${b.companyName || 'Buyer'})`,
          subtitle: `Buyer • ${b.country || 'International'} • ${b.email}`,
          status: bStatus,
          recommendedAction: b.recommendedAction,
          recommendationNote: b.recommendationNote,
          recommendedBy: b.recommendedBy,
          createdAt: b.createdAt,
          raw: b,
        });
      }
    }

    return items
      .filter((i) => kindFilter === 'all' || i.entityType === kindFilter)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }, [factories, suppliers, buyers, kindFilter]);

  const submitRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recommendTarget) return;
    setBusy(true);
    try {
      await ApiClient.recommendDecision({
        entityType: recommendTarget.entityType,
        entityId: recommendTarget.entityId,
        action: recAction,
        note: recNote,
        internalNotes: internalNotes.trim() || undefined,
      });
      await onRefresh();
      onBanner('success', `Submitted "${recAction}" recommendation and marked under review.`);
      setRecommendTarget(null);
      setRecNote('');
      setInternalNotes('');
    } catch (err: any) {
      onBanner('error', err.message || 'Unable to submit recommendation.');
    } finally {
      setBusy(false);
    }
  };

  const handleBuyerQuickDecision = async (buyerId: string, status: VerificationStatus) => {
    try {
      await ApiClient.verifyBuyerAdmin(buyerId, {
        status,
        accountStatus: status === 'verified' ? 'active' : undefined,
        remarks: `Buyer registration marked ${status} via Registration Queue.`,
      });
      await onRefresh();
      onBanner('success', `Buyer marked as ${status}.`);
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to update buyer status.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-700" />
            <span>Registration Requests &amp; Moderator Review Queue</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Unified queue across Factory, Supplier, and Buyer applications. Moderators can mark under review &amp; recommend; authorized Admins execute final approval.
          </p>
        </div>

        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as any)}
          className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold"
        >
          <option value="all">All Applications ({queueItems.length})</option>
          <option value="factory">Factories</option>
          <option value="supplier">Suppliers</option>
          <option value="buyer">Buyers</option>
        </select>
      </div>

      {queueItems.length === 0 ? (
        <div className="p-10 text-center bg-surface-muted rounded-2xl text-xs text-gray-500">
          No pending or under-review registration requests in this queue.
        </div>
      ) : (
        <div className="divide-y divide-gray-100 text-xs">
          {queueItems.map((item) => (
            <div key={`${item.entityType}-${item.id}`} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rmg-100 text-rmg-900 font-extrabold uppercase text-[10px]">
                    {item.entityType}
                  </span>
                  <strong className="text-sm text-gray-900">{item.name}</strong>
                  <VerificationBadge status={item.status} size="sm" />
                  {item.recommendedAction && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        item.recommendedAction === 'approve'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {item.recommendedAction === 'approve' ? (
                        <ThumbsUp className="w-3 h-3" />
                      ) : (
                        <ThumbsDown className="w-3 h-3" />
                      )}
                      <span>Recommended: {item.recommendedAction}</span>
                    </span>
                  )}
                </div>
                <div className="text-gray-500">{item.subtitle}</div>
                {item.recommendationNote && (
                  <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block">
                    <strong>Note ({item.recommendedBy || 'Reviewer'}):</strong> {item.recommendationNote}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {item.entityType === 'factory' && (
                  <button
                    type="button"
                    onClick={() => onReviewFactoryDocs(item.id)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-800 hover:bg-gray-50 font-bold"
                  >
                    Inspect Docs
                  </button>
                )}

                {canReviewDocs && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecommendTarget({
                        entityType: item.entityType,
                        entityId: item.id,
                        name: item.name,
                        existingNote: item.recommendationNote,
                      });
                      setRecAction(item.recommendedAction || 'approve');
                      setRecNote(item.recommendationNote || '');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                  >
                    Review &amp; Recommend
                  </button>
                )}

                {item.entityType === 'factory' && canApproveFac && (
                  <button
                    type="button"
                    onClick={() => onApproveFactory(item.raw)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
                {item.entityType === 'factory' && canRejectFac && (
                  <button
                    type="button"
                    onClick={() => onRejectFactory(item.raw)}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                  >
                    Reject
                  </button>
                )}

                {item.entityType === 'supplier' && canApproveSup && (
                  <>
                    <button
                      type="button"
                      onClick={() => onApproveSupplier(item.raw)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectSupplier(item.raw)}
                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                    >
                      Reject
                    </button>
                  </>
                )}

                {item.entityType === 'buyer' && canApproveBuyer && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleBuyerQuickDecision(item.id, 'verified')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBuyerQuickDecision(item.id, 'rejected')}
                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!recommendTarget}
        onClose={() => setRecommendTarget(null)}
        title={recommendTarget ? `Review & Recommend: ${recommendTarget.name}` : ''}
        description="Marks application Under Review, records internal notes, and logs a recommendation for final approval."
        maxWidth="md"
      >
        <form onSubmit={submitRecommendation} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Recommended Decision</label>
            <select
              value={recAction}
              onChange={(e) => setRecAction(e.target.value as 'approve' | 'reject')}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
            >
              <option value="approve">Recommend Approval</option>
              <option value="reject">Recommend Rejection</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Reviewer Recommendation Summary *</label>
            <textarea
              required
              rows={3}
              value={recNote}
              onChange={(e) => setRecNote(e.target.value)}
              placeholder="Summarize document checks and compliance findings..."
              className="w-full p-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Internal Administrative Note (Optional)</label>
            <textarea
              rows={2}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Private staff note..."
              className="w-full p-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setRecommendTarget(null)}
              className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rmg-900 text-white font-bold"
            >
              {busy ? 'Saving...' : 'Submit Recommendation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// UNIFIED VERIFICATION & CERTIFICATES DESK PANEL
// ============================================================================

interface VerificationDeskPanelProps {
  currentUser: UserProfile;
  documents: Array<{
    id: string;
    kind: 'factory_certification' | 'factory_document' | 'entity_document';
    entityType: 'factory' | 'supplier' | 'buyer';
    entityId: string;
    entityName: string;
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
    verifiedBy?: string;
    verifiedAt?: string;
    createdAt: string;
  }>;
  onRefresh: () => Promise<void>;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const VerificationDeskPanel: React.FC<VerificationDeskPanelProps> = ({
  currentUser,
  documents,
  onRefresh,
  onBanner,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'factory' | 'supplier' | 'buyer'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | VerificationStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const canReview = hasPermission(currentUser, 'documents.review');

  const filtered = useMemo(() => {
    return documents.filter((d) => {
      if (filterType !== 'all' && d.entityType !== filterType) return false;
      if (filterStatus !== 'all' && d.verificationStatus !== filterStatus) return false;
      return true;
    });
  }, [documents, filterType, filterStatus]);

  const handleOpenSigned = async (fileId: string, download: boolean) => {
    try {
      const { url } = await ApiClient.getSignedPrivateFileUrl(fileId, download);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      onBanner('error', err.message || 'Could not generate signed URL.');
    }
  };

  const handleDecision = async (doc: VerificationDeskPanelProps['documents'][0], status: VerificationStatus) => {
    setBusyId(doc.id);
    const remarks = noteById[doc.id]?.trim() || `Marked as ${status.replace('_', ' ')} by ${currentUser.fullName}`;
    try {
      if (doc.kind === 'factory_certification') {
        await ApiClient.verifyCertification(doc.entityId, doc.id, status, remarks);
      } else if (doc.kind === 'factory_document') {
        await ApiClient.verifyFactoryDocument(doc.entityId, doc.id, status, remarks);
      } else {
        await ApiClient.reviewEntityDocument(doc.id, { status, remarks, internalNotes: remarks });
      }
      await onRefresh();
      onBanner('success', `"${doc.title}" marked ${status.replace('_', ' ')}.`);
    } catch (err: any) {
      onBanner('error', err.message || 'Verification action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-700" />
            <span>Document &amp; Certificate Verification Desk</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Inspect compliance certificates, trade licenses, and private uploads via short-lived signed URLs (5-minute expiry).
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
          >
            <option value="all">All Entities</option>
            <option value="factory">Factory Docs &amp; Certs</option>
            <option value="supplier">Supplier Docs</option>
            <option value="buyer">Buyer Docs</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="verified">Approved</option>
            <option value="needs_correction">Changes Requested</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((doc) => {
          const exp = doc.expiryDate ? getCertificationExpiryInfo(doc.expiryDate) : null;
          return (
            <div
              key={`${doc.kind}-${doc.id}`}
              className="p-4 rounded-2xl border border-gray-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-[10px] font-extrabold uppercase">
                    {doc.entityType}
                  </span>
                  <strong className="text-sm text-gray-900">{doc.title}</strong>
                  <VerificationBadge status={doc.verificationStatus} size="sm" />
                  {exp && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${exp.badgeClass}`}>
                      {exp.status} ({formatDate(doc.expiryDate!)})
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-600">
                  Entity: <strong>{doc.entityName}</strong> • Type: {doc.documentType} • File: {doc.fileName}
                </div>
                {doc.adminRemarks && (
                  <div className="text-[11px] text-gray-500">Review note: {doc.adminRemarks}</div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  {doc.fileId && !doc.fileId.startsWith('local-') ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenSigned(doc.fileId!, false)}
                        className="text-rmg-800 font-bold inline-flex items-center gap-1 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Signed Preview (5m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenSigned(doc.fileId!, true)}
                        className="text-gray-700 font-bold inline-flex items-center gap-1 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" /> Secure Download
                      </button>
                    </>
                  ) : doc.fileUrl ? (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-rmg-800 font-bold inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open Attachment
                    </a>
                  ) : (
                    <span className="text-[11px] text-gray-400">Metadata record only</span>
                  )}
                </div>
              </div>

              {canReview && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 text-xs">
                  <input
                    type="text"
                    value={noteById[doc.id] || ''}
                    onChange={(e) => setNoteById((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                    placeholder="Internal review note..."
                    className="px-3 py-1.5 rounded-xl border border-gray-200 w-48"
                  />
                  <div className="flex items-center gap-1.5">
                    {doc.kind === 'factory_certification' && !hasPermission(currentUser, 'factories.approve') ? (
                      <span className="text-[11px] text-amber-700 font-semibold px-2">
                        Approval requires factories.approve
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => handleDecision(doc, 'verified')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => handleDecision(doc, 'needs_correction')}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold"
                    >
                      Correction
                    </button>
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => handleDecision(doc, 'rejected')}
                      className="px-2 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                      title="Reject document"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center bg-surface-muted rounded-2xl text-xs text-gray-500">
            No documents or certificates match this filter.
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// REPORTS & ANALYTICS PANEL
// ============================================================================

interface ReportsAnalyticsPanelProps {
  currentUser: UserProfile;
  reports: {
    dailyRegistrations: Array<{ period: string; users: number; factories: number; suppliers: number; buyers: number; total: number }>;
    monthlyRegistrations: Array<{ period: string; users: number; factories: number; suppliers: number; buyers: number; total: number }>;
    factoriesByLocation: Array<{ district: string; count: number }>;
    statusCounts: { approved: number; pending: number; rejected: number; suspended: number };
    userGrowth: Array<{ period: string; users: number }>;
    adminActivity: Array<{ actorName: string; actions: number }>;
  } | null;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const ReportsAnalyticsPanel: React.FC<ReportsAnalyticsPanelProps> = ({
  currentUser,
  reports,
  onBanner,
}) => {
  const canExport = hasPermission(currentUser, 'reports.export');
  const [periodView, setPeriodView] = useState<'monthly' | 'daily'>('monthly');

  const handleExport = async (dataset: 'factories' | 'suppliers' | 'buyers' | 'users' | 'audit_logs') => {
    try {
      await ApiClient.downloadAdminCsv(dataset);
      onBanner('success', `Exported ${dataset} CSV report.`);
    } catch (err: any) {
      onBanner('error', err.message || 'CSV export failed.');
    }
  };

  if (!reports) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs text-gray-500">
        Loading real-time SQLite analytics...
      </div>
    );
  }

  const pieData = [
    { name: 'Approved', value: reports.statusCounts.approved, color: '#047857' },
    { name: 'Pending / Review', value: reports.statusCounts.pending, color: '#d97706' },
    { name: 'Rejected', value: reports.statusCounts.rejected, color: '#e11d48' },
    { name: 'Suspended', value: reports.statusCounts.suspended, color: '#475569' },
  ].filter((d) => d.value > 0);

  const series = periodView === 'monthly' ? reports.monthlyRegistrations : reports.dailyRegistrations;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-700" />
            <span>Platform Analytics &amp; Compliance Reports</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Live SQLite registration trends, geographic distribution, verification breakdown, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="bg-surface-muted p-1 rounded-xl flex gap-1">
            <button
              type="button"
              onClick={() => setPeriodView('monthly')}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                periodView === 'monthly' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setPeriodView('daily')}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                periodView === 'daily' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              Daily (14d)
            </button>
          </div>

          {canExport && (
            <div className="flex flex-wrap gap-1.5">
              {(['factories', 'suppliers', 'buyers', 'users', 'audit_logs'] as const).map((ds) => (
                <button
                  key={ds}
                  type="button"
                  onClick={() => handleExport(ds)}
                  className="px-3 py-1.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5 text-lime-accent" />
                  <span className="capitalize">{ds.replace('_', ' ')} CSV</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-gray-900">
            {periodView === 'monthly' ? 'Monthly' : 'Daily'} Registrations Breakdown
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="factories" name="Factories" fill="#065f46" radius={[4, 4, 0, 0]} />
                <Bar dataKey="suppliers" name="Suppliers" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="buyers" name="Buyers" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="users" name="Other Users" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-gray-900">Factories by District / Cluster</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports.factoriesByLocation} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="district" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Factories" fill="#123b2e" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-gray-900">Approval vs Rejection Distribution</h3>
          <div className="h-60 flex items-center justify-center">
            {pieData.length === 0 ? (
              <span className="text-xs text-gray-400">No registration records available.</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-gray-900">Admin &amp; Governance Activity</h3>
          <div className="divide-y divide-gray-100 text-xs max-h-60 overflow-y-auto">
            {reports.adminActivity.map((a) => (
              <div key={a.actorName} className="py-2.5 flex items-center justify-between">
                <span className="font-bold text-gray-800">{a.actorName}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold">
                  {a.actions} action(s)
                </span>
              </div>
            ))}
            {reports.adminActivity.length === 0 && (
              <div className="py-6 text-center text-gray-400">No admin activity recorded yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WEBSITE SETTINGS PANEL
// ============================================================================

interface WebsiteSettingsPanelProps {
  currentUser: UserProfile;
  settings: SiteSettings | null;
  onSave: (updates: Partial<SiteSettings>) => Promise<void>;
  onResetSeed: () => void;
}

export const WebsiteSettingsPanel: React.FC<WebsiteSettingsPanelProps> = ({
  currentUser,
  settings,
  onSave,
  onResetSeed,
}) => {
  const [form, setForm] = useState<Partial<SiteSettings>>({});
  const [saving, setSaving] = useState(false);

  const effective = { ...settings, ...form } as SiteSettings;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      platformName: effective.platformName,
      tagline: effective.tagline,
      supportEmail: effective.supportEmail,
      maintenanceMode: effective.maintenanceMode,
      allowPublicRegistration: effective.allowPublicRegistration,
      requireFactoryVerificationForBids: effective.requireFactoryVerificationForBids,
      certExpiryAlertDays: effective.certExpiryAlertDays,
    });
    setSaving(false);
    setForm({});
  };

  if (!settings) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs text-gray-500">
        Loading website settings...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-700" />
          <span>Website &amp; Governance Settings</span>
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Persisted in SQLite <code className="bg-gray-100 px-1 rounded">site_settings</code> with immutable audit logging.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Platform Name</label>
            <input
              type="text"
              value={effective.platformName}
              onChange={(e) => setForm((f) => ({ ...f, platformName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Support Email</label>
            <input
              type="email"
              value={effective.supportEmail}
              onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">Platform Tagline</label>
            <input
              type="text"
              value={effective.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Certificate Expiry Alert Threshold (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={effective.certExpiryAlertDays}
              onChange={(e) => setForm((f) => ({ ...f, certExpiryAlertDays: Number(e.target.value) }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <label className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-surface-muted cursor-pointer">
            <div>
              <strong className="block text-gray-900">Allow Public User Registration</strong>
              <span className="text-[11px] text-gray-500">Controls /signup registration availability (Admins can never be created via public signup).</span>
            </div>
            <input
              type="checkbox"
              checked={effective.allowPublicRegistration}
              onChange={(e) => setForm((f) => ({ ...f, allowPublicRegistration: e.target.checked }))}
              className="rounded text-emerald-700"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-surface-muted cursor-pointer">
            <div>
              <strong className="block text-gray-900">Require Factory Verification for RFQ Bidding</strong>
              <span className="text-[11px] text-gray-500">Enforce compliance desk verification before quoting on buyer RFQs.</span>
            </div>
            <input
              type="checkbox"
              checked={effective.requireFactoryVerificationForBids}
              onChange={(e) => setForm((f) => ({ ...f, requireFactoryVerificationForBids: e.target.checked }))}
              className="rounded text-emerald-700"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl border border-amber-200 bg-amber-50/50 cursor-pointer">
            <div>
              <strong className="block text-gray-900">Maintenance Mode</strong>
              <span className="text-[11px] text-gray-600">Flag platform maintenance status in public health/settings metadata.</span>
            </div>
            <input
              type="checkbox"
              checked={effective.maintenanceMode}
              onChange={(e) => setForm((f) => ({ ...f, maintenanceMode: e.target.checked }))}
              className="rounded text-amber-700"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
          {isSuperAdmin(currentUser) ? (
            <button
              type="button"
              onClick={onResetSeed}
              className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Database Seed Dataset</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center gap-2 shadow-sm"
          >
            <Save className="w-4 h-4 text-lime-accent" />
            <span>{saving ? 'Saving...' : 'Save Website Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================================================
// SECURITY SETTINGS PANEL (SUPER ADMIN 2FA + SESSIONS + RATE LIMITS)
// ============================================================================

interface SecuritySettingsPanelProps {
  currentUser: UserProfile;
  settings: SiteSettings | null;
  sessions: Array<{
    id: string;
    userId: string;
    email: string;
    fullName: string;
    role: string;
    ipAddress?: string;
    userAgent?: string;
    createdAt: string;
    expiresAt: string;
    isCurrent: boolean;
  }>;
  onRefresh: () => Promise<void>;
  onRefreshSession: () => Promise<void>;
  onBanner: (type: 'success' | 'error', text: string) => void;
}

export const SecuritySettingsPanel: React.FC<SecuritySettingsPanelProps> = ({
  currentUser,
  settings,
  sessions,
  onRefresh,
  onRefreshSession,
  onBanner,
}) => {
  const owner = isSuperAdmin(currentUser);
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [sessionTimeoutHours, setSessionTimeoutHours] = useState<number>(settings?.sessionTimeoutHours || 24);
  const [maxLoginAttempts, setMaxLoginAttempts] = useState<number>(settings?.maxLoginAttemptsPerWindow || 25);
  const [busy, setBusy] = useState(false);

  if (!owner) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-rose-600 mx-auto" />
        <h3 className="text-base font-bold text-gray-900">Super Admin Security Controls Only</h3>
        <p className="text-xs text-gray-600">
          Security policies, active session revocation, and 2FA settings are exclusively restricted to the Super Admin owner.
        </p>
      </div>
    );
  }

  const handleBeginMfa = async () => {
    setBusy(true);
    try {
      const res = await ApiClient.beginMfaSetup();
      setMfaSetup(res);
      setBackupCodes(null);
      setVerifyCode('');
    } catch (err: any) {
      onBanner('error', err.message || 'Unable to start 2FA setup.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await ApiClient.enableMfaSetup(verifyCode);
      setBackupCodes(res.backupCodes);
      setMfaSetup(null);
      setVerifyCode('');
      await onRefreshSession();
      await onRefresh();
      onBanner('success', 'Super Admin 2FA enabled! Save your recovery backup codes safely.');
    } catch (err: any) {
      onBanner('error', err.message || 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await ApiClient.disableMfaSetup(disableCode);
      setDisableCode('');
      setBackupCodes(null);
      await onRefreshSession();
      await onRefresh();
      onBanner('success', 'Super Admin 2FA disabled.');
    } catch (err: any) {
      onBanner('error', err.message || 'Could not disable 2FA.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await ApiClient.revokeStaffSession(sessionId);
      await onRefresh();
      onBanner('success', 'Terminated staff session.');
    } catch (err: any) {
      onBanner('error', err.message || 'Could not revoke session.');
    }
  };

  const handleSaveSecurityPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await ApiClient.updateSiteSettings({
        sessionTimeoutHours,
        maxLoginAttemptsPerWindow: maxLoginAttempts,
      });
      await onRefresh();
      onBanner('success', 'Security policy updated.');
    } catch (err: any) {
      onBanner('error', err.message || 'Failed to update security settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Super Admin TOTP 2FA */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-emerald-700" />
              <span>Super Admin Multi-Factor Authentication (TOTP 2FA)</span>
            </h2>
            <p className="text-gray-500 mt-0.5">
              Optional authenticator app 2FA (Google Authenticator, Authy, 1Password). Once enabled, every login requires a 6-digit TOTP or recovery code.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full font-extrabold uppercase text-[11px] border ${
              currentUser.mfaEnabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {currentUser.mfaEnabled ? '2FA Enabled' : '2FA Not Enabled'}
          </span>
        </div>

        {!currentUser.mfaEnabled && !mfaSetup && (
          <button
            type="button"
            disabled={busy}
            onClick={handleBeginMfa}
            className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center gap-2"
          >
            <QrCode className="w-4 h-4 text-lime-accent" />
            <span>Configure TOTP Authenticator 2FA</span>
          </button>
        )}

        {mfaSetup && (
          <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4">
            <div className="flex flex-col md:flex-row gap-5 items-start">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(mfaSetup.otpauthUri)}`}
                alt="2FA Authenticator QR"
                className="w-40 h-40 rounded-xl border border-gray-200 bg-white p-2"
              />
              <div className="space-y-2 flex-1">
                <strong className="text-sm text-gray-900 block">1. Scan QR or Enter Manual Setup Key</strong>
                <p className="text-gray-600">
                  Scan this QR code in Google Authenticator, Authy, or Microsoft Authenticator, or enter this Base32 key manually:
                </p>
                <div className="p-2.5 rounded-xl bg-white border border-gray-200 font-mono text-sm font-bold tracking-wider select-all text-rmg-900">
                  {mfaSetup.secret}
                </div>
                <form onSubmit={handleEnableMfa} className="pt-2 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="px-3.5 py-2 rounded-xl border border-gray-200 font-mono tracking-widest w-48"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                  >
                    Verify &amp; Activate 2FA
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaSetup(null)}
                    className="px-3 py-2 rounded-xl border border-gray-200 text-gray-600 font-semibold"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {backupCodes && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Save Your One-Time Recovery Backup Codes (Shown Once)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {backupCodes.map((c) => (
                <code key={c} className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 font-mono text-center font-bold text-gray-900">
                  {c}
                </code>
              ))}
            </div>
          </div>
        )}

        {currentUser.mfaEnabled && (
          <form onSubmit={handleDisableMfa} className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-2">
            <span className="font-bold text-gray-700">Disable 2FA:</span>
            <input
              type="text"
              required
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value)}
              placeholder="Current 6-digit code"
              className="px-3 py-1.5 rounded-xl border border-gray-200 font-mono w-44"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold"
            >
              Disable 2FA
            </button>
          </form>
        )}
      </div>

      {/* Session & Rate-Limit Policies */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4 text-xs">
        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-emerald-700" />
          <span>Session Timeout &amp; Brute-Force Rate Limiting</span>
        </h3>
        <form onSubmit={handleSaveSecurityPolicy} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Session Token TTL (Hours)</label>
            <input
              type="number"
              min={1}
              max={720}
              value={sessionTimeoutHours}
              onChange={(e) => setSessionTimeoutHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Max Login Attempts / 15 min Window</label>
            <input
              type="number"
              min={5}
              max={200}
              value={maxLoginAttempts}
              onChange={(e) => setMaxLoginAttempts(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold inline-flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4 text-lime-accent" />
            <span>Update Policy</span>
          </button>
        </form>
      </div>

      {/* Active Staff Sessions */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4 text-xs">
        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          <span>Active Privileged Staff Sessions ({sessions.length})</span>
        </h3>
        <div className="divide-y divide-gray-100">
          {sessions.map((s) => (
            <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-gray-900">{s.fullName}</strong>
                  <span className="px-2 py-0.5 rounded bg-rmg-100 text-rmg-800 font-bold uppercase text-[10px]">
                    {s.role}
                  </span>
                  {s.isCurrent && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      Current Session
                    </span>
                  )}
                </div>
                <div className="text-gray-500">
                  {s.email} • IP: {s.ipAddress || 'local'} • Expires {formatDate(s.expiresAt)}
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s.id)}
                  className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold inline-flex items-center gap-1 self-start"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Revoke Session</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
