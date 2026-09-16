'use client';
import React, { useState, useEffect } from 'react';
import { costApi } from '../../lib/api-services';
import { useEditorStore } from '../../stores/editor-store';
import { CostEstimate } from '../../types/api';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { DollarSign, X, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';

interface CostModalProps {
  onClose: () => void;
}

export function CostModal({ onClose }: CostModalProps) {
  const [provider, setProvider] = useState<'aws' | 'gcp' | 'azure'>('aws');
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEstimate = async (selectedProvider = provider) => {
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
  };

  useEffect(() => {
    fetchEstimate(provider);
  }, [provider]);

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <DollarSign size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Cloud Cost Estimation</h2>
              <p className="text-xs text-slate-400">Projected infrastructure billing based on your active components</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {/* Provider selector */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              {(['aws', 'gcp', 'azure'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setProvider(p)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                    provider === p
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchEstimate(provider)}
              disabled={isLoading}
              className="gap-1.5 text-xs border-slate-800"
            >
              <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} /> Recalculate
            </Button>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-3">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Analyzing architecture resources and pricing...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          ) : estimate ? (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-slate-950 border-slate-800">
                  <div className="text-xs text-slate-400 font-medium mb-1">Estimated Monthly</div>
                  <div className="text-3xl font-extrabold text-blue-400 tracking-tight">
                    ${estimate.total_monthly?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
                    <span className="text-xs font-normal text-slate-500 ml-1.5">{estimate.currency || 'USD'}</span>
                  </div>
                </Card>
                <Card className="p-4 bg-slate-950 border-slate-800">
                  <div className="text-xs text-slate-400 font-medium mb-1">Estimated Yearly</div>
                  <div className="text-3xl font-extrabold text-slate-200 tracking-tight">
                    ${estimate.total_yearly?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
                    <span className="text-xs font-normal text-slate-500 ml-1.5">{estimate.currency || 'USD'}</span>
                  </div>
                </Card>
              </div>

              {/* Line Items Table */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Resource Line Items</h3>
                {estimate.line_items?.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                    No billable components present on canvas.
                  </div>
                ) : (
                  <div className="border border-slate-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="p-3">Component</th>
                          <th className="p-3">Resource Specs</th>
                          <th className="p-3 text-right">Monthly Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                        {estimate.line_items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                            <td className="p-3 font-medium text-slate-200">{item.component_label || item.component_type}</td>
                            <td className="p-3 text-slate-400 font-mono text-[11px]">{item.resource_description}</td>
                            <td className="p-3 text-right font-semibold text-slate-100">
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

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end">
          <Button variant="outline" onClick={onClose} className="border-slate-800 text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
