import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Download,
  ExternalLink,
  FileText,
  History,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Factory, VerificationStatus } from '../../types';
import { Modal } from '../common/Modal';
import { ComplianceScoreBadge, VerificationBadge } from '../common/Badge';
import { getCertificationExpiryInfo } from '../../lib/factoryConstants';
import { ApiClient } from '../../lib/api';
import { formatDate } from '../../lib/utils';

interface FactoryReviewModalProps {
  factory: Factory | null;
  onClose: () => void;
  onVerifyFactory: (factoryId: string, status: VerificationStatus, remarks: string) => void;
  onVerifyCertification: (
    factoryId: string,
    certId: string,
    status: VerificationStatus,
    remarks: string
  ) => Promise<void>;
  onVerifyDocument: (
    factoryId: string,
    docId: string,
    status: VerificationStatus,
    remarks: string
  ) => Promise<void>;
}

export const FactoryReviewModal: React.FC<FactoryReviewModalProps> = ({
  factory,
  onClose,
  onVerifyFactory,
  onVerifyCertification,
  onVerifyDocument,
}) => {
  const [remarks, setRemarks] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!factory) return null;

  const docs = factory.documents || [];
  const logs = factory.verificationLogs || [];
  const expiredOrExpiring = factory.certifications.filter((c) => {
    const info = getCertificationExpiryInfo(c.expiryDate);
    return info.status === 'Expired' || info.status === 'Expiring Soon';
  });

  const handleCertDecision = async (certId: string, status: VerificationStatus) => {
    setBusyId(certId);
    await onVerifyCertification(
      factory.id,
      certId,
      status,
      remarks.trim() || `Certification marked ${status.replace('_', ' ')} by Admin.`
    );
    setBusyId(null);
  };

  const handleDocDecision = async (docId: string, status: VerificationStatus) => {
    setBusyId(docId);
    await onVerifyDocument(
      factory.id,
      docId,
      status,
      remarks.trim() || `Document marked ${status.replace('_', ' ')} by Admin.`
    );
    setBusyId(null);
  };

  const handleFactoryDecision = (status: VerificationStatus) => {
    const defaultNote: Record<VerificationStatus, string> = {
      verified: 'All compliance certifications, machinery, and legal documents verified.',
      under_review: 'Application moved to active compliance desk review.',
      needs_correction: 'Additional or clearer supporting documents requested from factory owner.',
      rejected: 'Application does not meet LinkRMG verification standards.',
      draft: 'Returned to draft.',
      submitted: 'Marked as submitted.',
      pending: 'Moved to pending review.',
      suspended: 'Suspended pending administrative or compliance review.',
    };
    onVerifyFactory(factory.id, status, remarks.trim() || defaultNote[status]);
    setRemarks('');
    onClose();
  };

  return (
    <Modal
      isOpen={!!factory}
      onClose={onClose}
      title={`Compliance Review: ${factory.name}`}
      description="Inspect private legal documents, individual certifications, expiry alerts, and verification history before updating status."
      maxWidth="4xl"
    >
      <div className="space-y-6 text-xs">
        {/* Header Summary */}
        <div className="p-4 rounded-2xl bg-surface-muted border border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <VerificationBadge status={factory.verificationStatus} />
              <ComplianceScoreBadge score={factory.complianceScore} />
              {typeof factory.completionPercentage === 'number' && (
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-200 font-bold text-gray-700">
                  {factory.completionPercentage}% Complete
                </span>
              )}
            </div>
            <div className="text-gray-600">
              {factory.address}, {factory.district} • Reg #: <strong>{factory.registrationNumber || 'Not provided'}</strong> •{' '}
              {factory.totalWorkers.toLocaleString()} workers
            </div>
            {factory.authorizedPersonName && (
              <div className="text-gray-500">
                Authorized Contact: <strong>{factory.authorizedPersonName}</strong> ({factory.authorizedPersonDesignation || 'Representative'}) • {factory.contactEmail} • {factory.contactPhone}
              </div>
            )}
          </div>
        </div>

        {expiredOrExpiring.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Certification Expiry Alert ({expiredOrExpiring.length})</strong>
              <span>
                {expiredOrExpiring.map((c) => `${c.certificationName || c.certificationType} (${getCertificationExpiryInfo(c.expiryDate).status})`).join(', ')}
              </span>
            </div>
          </div>
        )}

        {/* Certifications Review */}
        <div className="space-y-2.5">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-emerald-700" />
            <span>Submitted Certifications ({factory.certifications.length})</span>
          </h3>

          {factory.certifications.length === 0 ? (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-500">
              No certifications uploaded by this factory.
            </div>
          ) : (
            <div className="space-y-2.5">
              {factory.certifications.map((cert) => {
                const exp = getCertificationExpiryInfo(cert.expiryDate);
                return (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {cert.certificationName || cert.certificationType}
                        </span>
                        <VerificationBadge status={cert.verificationStatus} size="sm" />
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${exp.badgeClass}`}>
                          {exp.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-600">
                        Issuer: {cert.issuer} • #{cert.certificateNumber || 'N/A'} • Expires {formatDate(cert.expiryDate)}
                      </div>
                      {(cert.pdfUrl || cert.imageUrl) && (
                        <div className="flex items-center gap-3 pt-0.5">
                          {cert.pdfUrl && (
                            <a
                              href={cert.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-rmg-800 font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" /> View PDF <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {cert.imageUrl && (
                            <a
                              href={cert.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-800 font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              View Scan <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === cert.id}
                        onClick={() => handleCertDecision(cert.id, 'verified')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Verify
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cert.id}
                        onClick={() => handleCertDecision(cert.id, 'needs_correction')}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cert.id}
                        onClick={() => handleCertDecision(cert.id, 'rejected')}
                        className="px-2 py-1.5 rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50 font-bold"
                        title="Reject certification"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Legal Documents Review */}
        <div className="space-y-2.5">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-rmg-800" />
            <span>Private Regulatory &amp; Legal Documents ({docs.length})</span>
          </h3>

          {docs.length === 0 ? (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-500">
              No private legal documents uploaded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900">{doc.title}</span>
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold">
                          {doc.documentType}
                        </span>
                        <VerificationBadge status={doc.verificationStatus} size="sm" />
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {doc.fileName} • {(doc.sizeBytes / 1024).toFixed(1)} KB
                      </div>
                      {!doc.fileId.startsWith('local-') && (
                        <div className="flex items-center gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const { url } = await ApiClient.getSignedPrivateFileUrl(doc.fileId, false);
                                window.open(url, '_blank', 'noopener,noreferrer');
                              } catch {
                                window.open(ApiClient.getPrivateFileUrl(doc.fileId, false), '_blank', 'noopener,noreferrer');
                              }
                            }}
                            className="text-rmg-800 font-semibold inline-flex items-center gap-1 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Signed Preview (5m)
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const { url } = await ApiClient.getSignedPrivateFileUrl(doc.fileId, true);
                                window.open(url, '_blank', 'noopener,noreferrer');
                              } catch {
                                window.open(ApiClient.getPrivateFileUrl(doc.fileId, true), '_blank', 'noopener,noreferrer');
                              }
                            }}
                            className="text-gray-700 font-semibold inline-flex items-center gap-1 hover:underline"
                          >
                            <Download className="w-3 h-3" /> Download
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => handleDocDecision(doc.id, 'verified')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => handleDocDecision(doc.id, 'needs_correction')}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold"
                      >
                        Re-upload
                      </button>
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => handleDocDecision(doc.id, 'rejected')}
                        className="px-2 py-1.5 rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50 font-bold"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
              ))}
            </div>
          )}
        </div>

        {/* Verification Remarks & Final Factory Decision */}
        <div className="p-4 rounded-2xl bg-surface-muted border border-gray-200 space-y-3">
          <label className="block font-bold text-gray-800 uppercase tracking-wider text-[11px]">
            Verification Remarks / Document Request Notes
          </label>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter feedback, compliance notes, or additional document requests for the factory owner..."
            className="w-full p-3 rounded-xl border border-gray-200 bg-white text-xs"
          />

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleFactoryDecision('under_review')}
              className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
            >
              Mark Under Review
            </button>
            <button
              type="button"
              onClick={() => handleFactoryDecision('needs_correction')}
              className="px-3.5 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold"
            >
              Request Documents / Changes
            </button>
            <button
              type="button"
              onClick={() => handleFactoryDecision('rejected')}
              className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold"
            >
              Reject Profile
            </button>
            <button
              type="button"
              onClick={() => handleFactoryDecision('verified')}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-lime-accent" />
              <span>Approve &amp; Verify Factory</span>
            </button>
          </div>
        </div>

        {/* History Timeline */}
        {logs.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-gray-600" />
              <span>Profile Verification History ({logs.length})</span>
            </h3>
            <div className="max-h-44 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl bg-white px-3">
              {logs.map((l) => (
                <div key={l.id} className="py-2 flex items-start justify-between gap-3 text-[11px]">
                  <div>
                    <div className="font-bold text-gray-900">{l.action}</div>
                    {l.remarks && <div className="text-gray-600">{l.remarks}</div>}
                    <div className="text-gray-400">By {l.actorName}</div>
                  </div>
                  <span className="text-gray-400 shrink-0">{formatDate(l.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
