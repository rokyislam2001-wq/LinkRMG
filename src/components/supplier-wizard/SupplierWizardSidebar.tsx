import React from 'react';
import {
  Check,
  Clock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { StepCompletionBreakdown } from '../../lib/supplierRegistrationConstants';
import { SupplierAdminStatus } from '../../types/supplierRegistration';
import { cn } from '../../lib/utils';

export interface WizardStepMeta {
  id: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SupplierWizardSidebarProps {
  steps: WizardStepMeta[];
  currentStep: number;
  completionPct: number;
  breakdown: StepCompletionBreakdown[];
  autoSaveLabel: string;
  adminStatus: SupplierAdminStatus;
  onSelectStep: (stepId: number) => void;
  onLoadSample: () => void;
  onResetDraft: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const SupplierWizardSidebar: React.FC<SupplierWizardSidebarProps> = ({
  steps,
  currentStep,
  completionPct,
  breakdown,
  autoSaveLabel,
  adminStatus,
  onSelectStep,
  onLoadSample,
  onResetDraft,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const breakdownMap = new Map(breakdown.map((b) => [b.step, b]));

  const sidebarContent = (
    <div className="bg-gradient-to-b from-rmg-950 via-rmg-900 to-[#0e2f25] text-white rounded-3xl p-5 shadow-xl border border-rmg-800/80 space-y-5">
      {/* Brand Header */}
      <div className="flex items-start justify-between gap-2 pb-4 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-lime-accent bg-white/10 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3 h-3" />
            <span>Supplier Onboarding</span>
          </div>
          <h2 className="text-base font-extrabold tracking-tight mt-2">
            LinkRMG Partner Portal
          </h2>
          <p className="text-[11px] text-emerald-200/80">
            Connecting Bangladesh RMG to the World
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="Close steps drawer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Completion Meter */}
      <div className="p-4 rounded-2xl bg-black/25 border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-100">
            Profile Completion
          </span>
          <span className="text-lg font-black text-lime-accent tabular-nums">
            {completionPct}%
          </span>
        </div>
        <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-emerald-300 to-lime-accent transition-all duration-500 ease-out"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-emerald-200/80">
          <span className="inline-flex items-center gap-1 truncate">
            <Clock className="w-3 h-3 shrink-0" />
            {autoSaveLabel}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/10 font-semibold text-[10px] shrink-0">
            {adminStatus}
          </span>
        </div>
      </div>

      {/* Steps Navigation */}
      <nav className="space-y-1">
        {steps.map((s) => {
          const Icon = s.icon;
          const isActive = currentStep === s.id;
          const info = breakdownMap.get(s.id);
          const isDone = Boolean(info?.isComplete);

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onSelectStep(s.id);
                onCloseMobile?.();
              }}
              className={cn(
                'w-full px-3 py-2.5 rounded-2xl text-left transition-all duration-200 flex items-center gap-3 group',
                isActive
                  ? 'bg-white text-rmg-950 shadow-md scale-[1.01]'
                  : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors text-xs font-bold',
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isDone
                    ? 'bg-emerald-500/25 text-lime-accent'
                    : 'bg-white/10 text-emerald-200 group-hover:bg-white/15'
                )}
              >
                {isDone && !isActive ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold truncate">
                    {s.id}. {s.title}
                  </span>
                  {info && (
                    <span
                      className={cn(
                        'text-[10px] font-semibold tabular-nums shrink-0',
                        isActive
                          ? 'text-emerald-700'
                          : isDone
                          ? 'text-lime-accent'
                          : 'text-emerald-300/60'
                      )}
                    >
                      {info.percentage}%
                    </span>
                  )}
                </div>
                <p
                  className={cn(
                    'text-[10px] truncate mt-0.5',
                    isActive ? 'text-gray-500' : 'text-emerald-200/65'
                  )}
                >
                  {s.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Utility Actions */}
      <div className="pt-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => {
            onLoadSample();
            onCloseMobile?.();
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-lime-accent text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load Sample Supplier Data</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onResetDraft();
            onCloseMobile?.();
          }}
          className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200/80 hover:text-white text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Clear Form Draft</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-sm flex"
          onClick={onCloseMobile}
        >
          <div
            className="w-[300px] max-w-[85vw] h-full overflow-y-auto p-3 animate-wizard-step"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
