'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { costApi } from '../../lib/api-services';
import { useEditorStore } from '../../stores/editor-store';
import { CostEstimate } from '../../types/api';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { DollarSign, X, AlertCircle, RefreshCw, Cloud } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { cn } from '../../lib/utils';

interface CostModalProps {
  onClose: () => void;
}

type ProviderKey = 'aws' | 'gcp' | 'azure';
const PROVIDERS: { id: ProviderKey; label: string }[] = [
  { id: 'aws', label: 'AWS' },
  { id: 'gcp', label: 'GCP' },
  { id: 'azure', label: 'Azure' },
];

const BAR_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

export function CostModal({ onClose }: CostModalProps) {
  const [provider, setProvider] = useState<ProviderKey>('aws');
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEstimate = useCallback(async (selectedProvider: ProviderKey) => {
    setIsLoading(true);
    setError(null);
    try {
      const arch = useEditorStore.getState().getSerializableArchitecture();
      const data = await costApi.estimate(arch, selectedProvider);
      setEstimate(data);
    } catch (err: any) {
      setError(err.message || 'Failed to calculate cloud cost estimate.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEstimate(provider);
  }, [provider, fetchEstimate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cloud Cost Estimation"
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
      >
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <DollarSign size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Cloud Cost Estimation</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Projected infrastructure billing across AWS, GCP, or Azure</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
              <Cloud size={14} className="text-amber-500 dark:text-amber-400 ml-2 mr-1" />
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setProvider(p.id)}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold transition-all',
                    provider === p.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchEstimate(provider)}
              disabled={isLoading}
              className="gap-1.5 text-xs border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} /> Recalculate
            </Button>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 gap-3">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Analyzing architecture resources and {provider.toUpperCase()} pricing...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          ) : estimate ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">Estimated Monthly</div>
                  <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight font-mono">
                    ${estimate.total_monthly?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
                    <span className="text-xs font-normal text-slate-500 ml-1.5">{estimate.currency || 'USD'}</span>
                  </div>
                </Card>
                <Card className="p-4 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">Estimated Yearly</div>
                  <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-200 tracking-tight font-mono">
                    ${estimate.total_yearly?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
                    <span className="text-xs font-normal text-slate-500 ml-1.5">{estimate.currency || 'USD'}</span>
                  </div>
                </Card>
              </div>

              {estimate.line_items?.length > 0 && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-2">
                    Cost Distribution by Component
                  </div>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={estimate.line_items} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <XAxis type="number" tick={{ fontSize: 10 }} unit="$" />
                        <YAxis type="category" dataKey="component_label" width={120} tick={{ fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{ fontSize: '11px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc' }}
                        />
                        <Bar dataKey="monthly_cost" name="Monthly ($)" radius={[0, 4, 4, 0]}>
                          {estimate.line_items.map((_, idx) => (
                            <Cell key={idx} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3">Resource Line Items</h3>
                {estimate.line_items?.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    No billable components present on canvas.
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                      <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="p-3">Component</th>
                          <th className="p-3">Resource Specs</th>
                          <th className="p-3 text-right">Monthly Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
                        {estimate.line_items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-200">{item.component_label || item.component_type}</td>
                            <td className="p-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">{item.resource_description}</td>
                            <td className="p-3 text-right font-semibold text-slate-900 dark:text-slate-100 font-mono">
                              ${item.monthly_cost?.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {estimate.disclaimer && (
                <p className="text-[11px] text-slate-500 italic">
                  * {estimate.disclaimer}
                </p>
              )}
            </>
          ) : null}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <Button variant="outline" onClick={onClose} className="border-slate-300 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
