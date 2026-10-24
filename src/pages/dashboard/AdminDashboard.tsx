import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { VerificationBadge, ComplianceScoreBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Factory, VerificationStatus } from '../../types';
import { 
  ShieldCheck, 
  Users, 
  Building2, 
  Layers, 
  FileText, 
  Check, 
  X, 
  AlertTriangle, 
  RotateCcw, 
  Clock, 
  Search,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { formatDate } from '../../lib/utils';

export const AdminDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { 
    factories, 
    suppliers, 
    buyerRequests, 
    jobs, 
    inquiries, 
    auditLogs, 
    updateFactoryVerification,
    resetToInitialData 
  } = useData();

  const [auditNote, setAuditNote] = useState('');
  const [selectedFactoryForAction, setSelectedFactoryForAction] = useState<Factory | null>(null);
  const [targetStatus, setTargetStatus] = useState<VerificationStatus>('verified');
  const [resetConfirmed, setResetConfirmed] = useState(false);

  // Verification queue: factories needing review or all factories
  const pendingFactories = factories.filter(f => f.verificationStatus === 'pending');
  const verifiedCount = factories.filter(f => f.verificationStatus === 'verified').length;

  const handleOpenAction = (factory: Factory, status: VerificationStatus) => {
    setSelectedFactoryForAction(factory);
    setTargetStatus(status);
    setAuditNote(
      status === 'verified' 
        ? 'Reviewed amfori BSCI and environmental audit documentation. Verified valid.'
        : status === 'needs_correction'
        ? 'Please re-upload higher resolution copy of certificate with valid expiration date.'
        : 'Does not meet minimum criteria.'
    );
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFactoryForAction) return;

    updateFactoryVerification(selectedFactoryForAction.id, targetStatus, auditNote);
    setSelectedFactoryForAction(null);
    setAuditNote('');
  };

  const handleResetData = () => {
    if (window.confirm('Reset all factories, RFQs, and inquiries to default sample dataset?')) {
      resetToInitialData();
      setResetConfirmed(true);
      setTimeout(() => setResetConfirmed(false), 3000);
    }
  };

  return (
    <div className="bg-surface-muted min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="bg-rmg-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-rmg-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-lime-accent text-rmg-900 flex items-center justify-center font-bold text-2xl">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-rmg-800 text-lime-accent font-bold px-2.5 py-0.5 rounded-full uppercase">
                  Platform Administration Console
                </span>
                <span className="text-xs text-rmg-300">Level 5 Security</span>
              </div>
              <h1 className="text-2xl font-extrabold text-white mt-1">
                Loomatrix Governance & Verification Center
              </h1>
              <p className="text-xs text-rmg-200">
                Logged in as {currentUser?.fullName || 'Kamal Hossain (Platform Admin)'} • Real-time DB sync
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleResetData}
              className="px-4 py-2.5 bg-rmg-800 hover:bg-rmg-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 border border-rmg-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-lime-accent" />
              <span>Reset Demo Seed Data</span>
            </button>
          </div>
        </div>

        {resetConfirmed && (
          <div className="mb-6 p-4 bg-emerald-100 text-emerald-900 rounded-2xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Database successfully refreshed with authentic Bangladesh RMG sample records.</span>
          </div>
        )}

        {/* Database-Backed Platform Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Factories</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{factories.length}</div>
            <span className="text-xs text-emerald-700 font-semibold">{verifiedCount} verified</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Pending Review</span>
            <div className="text-2xl font-black text-amber-600 mt-1">{pendingFactories.length}</div>
            <span className="text-xs text-gray-500 font-medium">Needs desk audit</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Active RFQs</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{buyerRequests.length}</div>
            <span className="text-xs text-gray-500 font-medium">Buyer programs</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Suppliers Listed</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{suppliers.length}</div>
            <span className="text-xs text-gray-500 font-medium">Mills & accessories</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Inquiries Handled</span>
            <div className="text-2xl font-black text-gray-900 mt-1">{inquiries.length}</div>
            <span className="text-xs text-gray-500 font-medium">B2B threads</span>
          </div>
        </div>

        {/* Section 10: Verification Workflow Queue */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm mb-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <h2 className="text-lg font-bold text-gray-900">
                  Business Profile Verification Queue (Section 10 Workflow)
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Administrators review uploaded certificates and factory machinery to assign or modify official verification status.
              </p>
            </div>

            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
              {pendingFactories.length} Pending Actions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="p-3 font-bold text-gray-700">Factory Name & Location</th>
                  <th className="p-3 font-bold text-gray-700">Audit Score</th>
                  <th className="p-3 font-bold text-gray-700">Certificates Submitted</th>
                  <th className="p-3 font-bold text-gray-700">Current Status</th>
                  <th className="p-3 font-bold text-gray-700 text-right">Verification Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {factories.map(fac => (
                  <tr key={fac.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <strong className="text-gray-900 block font-bold text-sm">{fac.name}</strong>
                      <span className="text-gray-500">{fac.district}, Bangladesh ({fac.manufacturingTypes.join(', ')})</span>
                    </td>
                    <td className="p-3">
                      <ComplianceScoreBadge score={fac.complianceScore} />
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {fac.certifications.map(c => (
                          <span key={c.id} className="text-[10px] bg-gray-100 text-gray-800 px-2 py-0.5 rounded font-medium">
                            {c.certificationType}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <VerificationBadge status={fac.verificationStatus} size="sm" />
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {fac.verificationStatus !== 'verified' && (
                          <button
                            onClick={() => handleOpenAction(fac, 'verified')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1 shadow-sm"
                            title="Approve verification"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>
                        )}
                        {fac.verificationStatus !== 'needs_correction' && (
                          <button
                            onClick={() => handleOpenAction(fac, 'needs_correction')}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-100 text-sky-800 hover:bg-sky-200 font-bold flex items-center gap-1"
                            title="Request correction"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Correction</span>
                          </button>
                        )}
                        {fac.verificationStatus !== 'rejected' && (
                          <button
                            onClick={() => handleOpenAction(fac, 'rejected')}
                            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50 font-bold"
                            title="Reject profile"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Platform Security & Audit Logs</h2>
              <p className="text-xs text-gray-500">Immutable record of administrative verifications, approvals, and profile changes.</p>
            </div>
          </div>

          <div className="divide-y divide-gray-100 text-xs">
            {auditLogs.map(log => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900">{log.action}</span>
                    <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded uppercase font-semibold">
                      {log.entityType}
                    </span>
                  </div>
                  <p className="text-gray-600 mt-0.5">{log.details}</p>
                </div>

                <div className="text-right shrink-0 text-gray-400 text-[11px]">
                  <div>By: {log.actorName}</div>
                  <div>{formatDate(log.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Verification Action Modal */}
      <Modal
        isOpen={!!selectedFactoryForAction}
        onClose={() => setSelectedFactoryForAction(null)}
        title={`Set Status: ${targetStatus.toUpperCase()} for ${selectedFactoryForAction?.name}`}
        description="Recorded in permanent audit log. An automated notification will be delivered to the factory owner."
        maxWidth="md"
      >
        <form onSubmit={handleConfirmAction} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Audit Notes & Reason for Decision
            </label>
            <textarea
              required
              rows={4}
              value={auditNote}
              onChange={e => setAuditNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-200 text-xs leading-relaxed"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setSelectedFactoryForAction(null)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-bold bg-rmg-900 text-white hover:bg-rmg-800 text-xs shadow-sm"
            >
              Confirm Status Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
