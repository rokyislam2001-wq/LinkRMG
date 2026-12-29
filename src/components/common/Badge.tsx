import React from 'react';
import { VerificationStatus } from '../../types';
import { CheckCircle2, Clock, AlertTriangle, XCircle, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

interface VerificationBadgeProps {
  status: VerificationStatus;
  showIcon?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  status,
  showIcon = true,
  className,
  size = 'md'
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  switch (status) {
    case 'verified':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300', sizeClasses, className)}>
          {showIcon && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
          <span>Verified Profile</span>
        </span>
      );
    case 'draft':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-gray-100 text-gray-700 border border-gray-300', sizeClasses, className)}>
          {showIcon && <Clock className="w-3.5 h-3.5 text-gray-500" />}
          <span>Draft</span>
        </span>
      );
    case 'submitted':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-300', sizeClasses, className)}>
          {showIcon && <Clock className="w-3.5 h-3.5 text-indigo-600" />}
          <span>Submitted</span>
        </span>
      );
    case 'pending':
    case 'under_review':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300', sizeClasses, className)}>
          {showIcon && <Clock className="w-3.5 h-3.5 text-amber-600" />}
          <span>Under Review</span>
        </span>
      );
    case 'needs_correction':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-sky-50 text-sky-800 border border-sky-300', sizeClasses, className)}>
          {showIcon && <AlertTriangle className="w-3.5 h-3.5 text-sky-600" />}
          <span>Changes Requested</span>
        </span>
      );
    case 'rejected':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300', sizeClasses, className)}>
          {showIcon && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
          <span>Rejected</span>
        </span>
      );
    case 'suspended':
      return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300', sizeClasses, className)}>
          {showIcon && <AlertTriangle className="w-3.5 h-3.5 text-slate-600" />}
          <span>Suspended</span>
        </span>
      );
    default:
      return null;
  }
};

export const ComplianceScoreBadge: React.FC<{ score: number; className?: string }> = ({ score, className }) => {
  const isHigh = score >= 90;
  return (
    <div className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold', 
      isHigh ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-800 border border-gray-200',
      className
    )}>
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
      <span>{score}% Audit Score</span>
    </div>
  );
};
