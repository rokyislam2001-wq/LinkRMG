import React, { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  CertificateVerificationStatus,
  SupplierAdminStatus,
  SupplierRegistrationData,
  UploadedAsset,
} from '../../types/supplierRegistration';
import { SupplierRegistrationService } from '../../lib/supplierRegistrationService';
import { getAdminStatusStyle } from '../../lib/supplierRegistrationConstants';
import { SupplierProfilePreview } from '../supplier-wizard/SupplierProfilePreview';
import { AssetPreviewModal } from '../supplier-wizard/AssetPreviewModal';
import { cn } from '../../lib/utils';

interface SupplierRegistrationReviewModalProps {
  registration: SupplierRegistrationData | null;
  adminName: string;
  onClose: () => void;
  onUpdated: (updated: SupplierRegistrationData) => void;
}

export const SupplierRegistrationReviewModal: React.FC<SupplierRegistrationReviewModalProps> = ({
  registration,
  adminName,
  onClose,
  onUpdated,
}) => {
  const [remarks, setRemarks] = useState(registration?.adminRemarks || '');
  const [previewAsset, setPreviewAsset] = useState<UploadedAsset | null>(null);
  const [tab, setTab] = useState<'certs' | 'profile'>('certs');

  if (!registration) return null;

  const statusStyle = getAdminStatusStyle(registration.adminStatus);

  const handleCertDecision = (certId: string, status: CertificateVerificationStatus) => {
    const updated = SupplierRegistrationService.adminUpdateCertificateStatus(
      registration.id,
      certId,
      status,
      adminName,
      status === 'Rejected' ? 'Certificate could not be verified. Please re-upload a clear copy.' : 'Verified against issuing body records.'
    );
    if (updated) onUpdated(updated);
  };

  const handleOverallDecision = (status: SupplierAdminStatus) => {
    const updated = SupplierRegistrationService.adminUpdateStatus(
      registration.id,
      status,
      adminName,
      remarks || (status === 'Verified' ? 'Approved by LinkRMG Compliance Desk.' : 'Please review compliance remarks and resubmit.')
    );
    if (updated) onUpdated(updated);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-surface-muted rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-rmg-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-lime-accent flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold truncate">
                Admin Review: {registration.companyInfo.companyName}
              </h3>
              <p className="text-[11px] text-emerald-200/80 flex items-center gap-2">
                <span>Completion: {registration.completionPercentage}%</span>
                <span>•</span>
                <span>{registration.certifications.length} Certificate(s)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={cn(
                'px-2.5 py-1 rounded-full text-xs font-extrabold border bg-white/95',
                statusStyle.text,
                statusStyle.border
              )}
            >
              {registration.adminStatus}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 text-emerald-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-6 pt-3 bg-white border-b border-gray-200 flex items-center gap-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('certs')}
            className={cn(
              'pb-3 border-b-2 transition-colors flex items-center gap-1.5',
              tab === 'certs'
                ? 'border-emerald-600 text-emerald-800'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            )}
          >
            <Award className="w-4 h-4" />
            <span>Certificate Verification ({registration.certifications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={cn(
              'pb-3 border-b-2 transition-colors flex items-center gap-1.5',
              tab === 'profile'
                ? 'border-emerald-600 text-emerald-800'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            )}
          >
            <FileText className="w-4 h-4" />
            <span>Full Supplier Profile &amp; Docs</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'certs' ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  Authorized LinkRMG Admin action: Certificates remain <strong>Pending Review</strong> until explicitly verified or rejected below.
                </span>
              </div>

              {registration.certifications.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-dashed border-gray-300 text-center text-xs text-gray-500">
                  No certificates uploaded by this supplier yet.
                </div>
              ) : (
                registration.certifications.map((cert) => {
                  const Icon =
                    cert.verificationStatus === 'Verified'
                      ? CheckCircle2
                      : cert.verificationStatus === 'Rejected'
                      ? XCircle
                      : Clock;
                  return (
                    <div
                      key={cert.id}
                      className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-rmg-950 text-lime-accent text-[10px] font-extrabold">
                            {cert.categoryKey}
                          </span>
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
                            <Icon className="w-3 h-3" />
                            {cert.verificationStatus}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-gray-900">{cert.certificateName}</p>
                        <p className="text-xs text-gray-500">
                          #{cert.certificateNumber || '—'} • Issuer: {cert.issuingOrganization || '—'} • Expires: {cert.expiryDate || '—'}
                        </p>
                        <div className="flex items-center gap-3 pt-1">
                          {cert.pdfFile && (
                            <button
                              type="button"
                              onClick={() => cert.pdfFile && setPreviewAsset(cert.pdfFile)}
                              className="text-xs font-bold text-emerald-700 hover:underline"
                            >
                              Preview PDF
                            </button>
                          )}
                          {cert.imageFile && (
                            <button
                              type="button"
                              onClick={() => cert.imageFile && setPreviewAsset(cert.imageFile)}
                              className="text-xs font-bold text-emerald-700 hover:underline"
                            >
                              Preview Scan Image
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCertDecision(cert.id, 'Verified')}
                          disabled={cert.verificationStatus === 'Verified'}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCertDecision(cert.id, 'Rejected')}
                          disabled={cert.verificationStatus === 'Rejected'}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <SupplierProfilePreview
              data={registration}
              onPreviewAsset={setPreviewAsset}
              showPrivateDocs
            />
          )}

          {/* Remarks Input */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 space-y-2">
            <label className="block text-xs font-extrabold text-gray-800 uppercase tracking-wider">
              Admin Compliance Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add verification notes or feedback for the supplier..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOverallDecision('Incomplete')}
              className="px-3.5 py-2 rounded-xl border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-bold"
            >
              Mark Incomplete
            </button>
            <button
              type="button"
              onClick={() => handleOverallDecision('Pending Review')}
              className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
            >
              Keep Pending
            </button>
            <button
              type="button"
              onClick={() => handleOverallDecision('Rejected')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reject Profile
            </button>
            <button
              type="button"
              onClick={() => handleOverallDecision('Verified')}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Approve &amp; Verify Supplier
            </button>
          </div>
        </div>
      </div>

      <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} />
    </div>
  );
};
