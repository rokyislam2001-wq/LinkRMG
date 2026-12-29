import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SupplierAdminStatus } from '../../types/supplierRegistration';
import { getAdminStatusStyle } from '../../lib/supplierRegistrationConstants';
import { cn } from '../../lib/utils';

interface SupplierStatusBannerProps {
  status: SupplierAdminStatus;
  completionPct: number;
  adminRemarks?: string;
  reviewedBy?: string;
  submittedAt?: string;
  pendingCertCount?: number;
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
}

export const SupplierStatusBanner: React.FC<SupplierStatusBannerProps> = ({
  status,
  completionPct,
  adminRemarks,
  reviewedBy,
  submittedAt,
  pendingCertCount = 0,
  onAction,
  actionLabel,
  className,
}) => {
  const style = getAdminStatusStyle(status);

  const Icon =
    status === 'Verified'
      ? CheckCircle2
      : status === 'Pending Review'
      ? Clock
      : status === 'Rejected'
      ? XCircle
      : AlertTriangle;

  return (
    <div
      className={cn(
        'rounded-3xl border p-5 sm:p-6 shadow-sm space-y-4',
        style.bg,
        style.border,
        className
      )}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/80 border border-white flex items-center justify-center shrink-0 shadow-xs">
            <Icon className={cn('w-6 h-6', style.text)} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-extrabold border bg-white/90',
                  style.text,
                  style.border
                )}
              >
                <span className={cn('w-2 h-2 rounded-full', style.dot)} />
                {status}
              </span>
              <span className="text-[11px] font-bold text-gray-600">
                Profile Completion: {completionPct}%
              </span>
              {pendingCertCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 border border-amber-200 text-amber-800 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  {pendingCertCount} Cert{pendingCertCount > 1 ? 's' : ''} Pending Admin Review
                </span>
              )}
            </div>
            <p className="text-xs text-gray-700 leading-relaxed max-w-2xl">
              {style.description}
            </p>
            {(submittedAt || reviewedBy) && (
              <p className="text-[11px] text-gray-500 flex flex-wrap items-center gap-3">
                {submittedAt && (
                  <span>Submitted: {new Date(submittedAt).toLocaleDateString()}</span>
                )}
                {reviewedBy && (
                  <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Reviewed by {reviewedBy}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="px-4 py-2.5 rounded-xl bg-rmg-950 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 text-lime-accent" />
          </button>
        )}
      </div>

      {adminRemarks && (
        <div className="p-3.5 rounded-2xl bg-white/85 border border-gray-200/80 text-xs text-gray-800">
          <strong className="font-extrabold text-gray-900 block mb-0.5">
            LinkRMG Admin Compliance Remarks
          </strong>
          <span>{adminRemarks}</span>
        </div>
      )}

      {/* 4-State Status Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {(['Incomplete', 'Pending Review', 'Verified', 'Rejected'] as SupplierAdminStatus[]).map(
          (state) => {
            const isCurrent = status === state;
            const sStyle = getAdminStatusStyle(state);
            return (
              <div
                key={state}
                className={cn(
                  'px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 transition-all',
                  isCurrent
                    ? 'bg-white border-emerald-500 text-gray-900 shadow-xs ring-1 ring-emerald-500/20'
                    : 'bg-white/40 border-gray-200/70 text-gray-400'
                )}
              >
                <span
                  className={cn(
                    'w-2 h-2 rounded-full shrink-0',
                    isCurrent ? sStyle.dot : 'bg-gray-300'
                  )}
                />
                <span className="truncate">{state}</span>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
};
