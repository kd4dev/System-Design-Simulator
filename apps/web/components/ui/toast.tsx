'use client';
import React from 'react';
import { useToastStore, ToastVariant } from '../../stores/toast-store';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

const variantConfig: Record<ToastVariant, { icon: React.ReactNode; className: string }> = {
  success: { icon: <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />, className: 'border-emerald-500/30 bg-white/95 dark:bg-slate-900/95 text-emerald-600 dark:text-emerald-400' },
  error: { icon: <AlertCircle size={16} className="text-red-500 shrink-0" />, className: 'border-red-500/30 bg-white/95 dark:bg-slate-900/95 text-red-600 dark:text-red-400' },
  warning: { icon: <AlertTriangle size={16} className="text-amber-500 shrink-0" />, className: 'border-amber-500/30 bg-white/95 dark:bg-slate-900/95 text-amber-600 dark:text-amber-400' },
  info: { icon: <Info size={16} className="text-blue-500 shrink-0" />, className: 'border-blue-500/30 bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400' },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const config = variantConfig[t.variant];
        return (
          <div
            key={t.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl backdrop-blur-sm animate-in slide-in-from-right-5 fade-in duration-200',
              config.className
            )}
          >
            {config.icon}
            <span className="text-xs font-medium text-slate-800 dark:text-slate-200 flex-1">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-300">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}