'use client';
import React from 'react';
import { useToastStore, ToastVariant } from '../../stores/toast-store';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

const variantConfig: Record<ToastVariant, { icon: React.ReactNode; className: string }> = {
  success: { icon: <CheckCircle2 size={16} />, className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' },
  error: { icon: <AlertCircle size={16} />, className: 'border-red-500/30 bg-red-500/10 text-red-400' },
  warning: { icon: <AlertTriangle size={16} />, className: 'border-amber-500/30 bg-amber-500/10 text-amber-400' },
  info: { icon: <Info size={16} />, className: 'border-blue-500/30 bg-blue-500/10 text-blue-400' },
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
              'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg backdrop-blur-sm animate-in slide-in-from-right-5 fade-in duration-200',
              config.className
            )}
          >
            {config.icon}
            <span className="text-xs font-medium text-slate-200 flex-1">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="text-slate-500 hover:text-slate-300">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}