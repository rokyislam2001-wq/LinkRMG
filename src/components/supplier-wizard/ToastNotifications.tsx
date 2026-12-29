import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
            ? AlertCircle
            : Info;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto animate-toast-in rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md flex items-start gap-2.5 text-xs font-medium',
              toast.variant === 'success' && 'bg-emerald-950/95 text-emerald-50 border-emerald-700',
              toast.variant === 'error' && 'bg-rose-950/95 text-rose-50 border-rose-700',
              toast.variant === 'info' && 'bg-slate-900/95 text-slate-50 border-slate-700'
            )}
          >
            <Icon
              className={cn(
                'w-4 h-4 shrink-0 mt-0.5',
                toast.variant === 'success' && 'text-lime-accent',
                toast.variant === 'error' && 'text-rose-400',
                toast.variant === 'info' && 'text-sky-400'
              )}
            />
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-white/60 hover:text-white transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
