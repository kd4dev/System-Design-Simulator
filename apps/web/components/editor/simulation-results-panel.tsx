'use client';
import React, { useState } from 'react';
import { X, BarChart3, AlertTriangle, DollarSign, ChevronDown, ChevronUp, Activity, Clock, Zap, Server } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SimulationResultsPanelProps {
  results: any;
  cost: any;
  onClose: () => void;
}

export function SimulationResultsPanel({ results, cost, onClose }: SimulationResultsPanelProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'bottlenecks' | 'cost' | 'nodes'>('metrics');
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (!results) return null;

  const summary = results.summary_metrics || {};
  const bottlenecks = results.bottlenecks || [];
  const nodeMetrics = results.node_metrics || {};
  const costItems = cost?.line_items || [];

  const tabs = [
    { id: 'metrics' as const, label: 'Summary', icon: BarChart3 },
    { id: 'bottlenecks' as const, label: `Bottlenecks${bottlenecks.length > 0 ? ` (${bottlenecks.length})` : ''}`, icon: AlertTriangle },
    { id: 'nodes' as const, label: 'Per-Node', icon: Server },
    { id: 'cost' as const, label: 'Cost', icon: DollarSign },
  ];

  return (
    <div className="border-t border-white/10 bg-[#0a0a0a] text-slate-100 flex flex-col" style={{ maxHeight: isCollapsed ? '44px' : '340px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-[#080808] shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Activity size={14} className="text-green-400" />
            <span className="text-xs font-bold text-slate-200">Simulation Results</span>
          </div>
          <div className="flex gap-0.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setIsCollapsed(false); }}
                className={cn(
                  'px-3 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5',
                  activeTab === tab.id
                    ? 'bg-white/10 text-white'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                )}
              >
                <tab.icon size={12} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-slate-500 hover:text-white hover:bg-white/10 transition-colors"
          >
            {isCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-500 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'metrics' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              <MetricCard label="Avg Throughput" value={`${(summary.avg_throughput || 0).toLocaleString()} req/s`} icon={<Zap size={14} className="text-blue-400" />} />
              <MetricCard label="Peak Throughput" value={`${(summary.peak_throughput || 0).toLocaleString()} req/s`} icon={<Zap size={14} className="text-emerald-400" />} />
              <MetricCard label="Avg Latency" value={`${(summary.avg_latency || 0).toFixed(1)} ms`} icon={<Clock size={14} className="text-amber-400" />} />
              <MetricCard label="P95 Latency" value={`${(summary.p95_latency || 0).toFixed(1)} ms`} icon={<Clock size={14} className="text-orange-400" />} />
              <MetricCard label="P99 Latency" value={`${(summary.p99_latency || 0).toFixed(1)} ms`} icon={<Clock size={14} className="text-red-400" />} />
              <MetricCard label="Error Rate" value={`${((summary.overall_error_rate || 0) * 100).toFixed(2)}%`} icon={<AlertTriangle size={14} className="text-red-400" />} highlight={summary.overall_error_rate > 0.01} />
            </div>
          )}

          {activeTab === 'bottlenecks' && (
            <div className="space-y-2">
              {bottlenecks.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                    <Zap size={20} />
                  </div>
                  <p className="text-sm font-medium text-slate-300">No bottlenecks detected</p>
                  <p className="text-xs text-slate-500 mt-1">Your architecture handles the configured traffic well.</p>
                </div>
              ) : (
                bottlenecks.map((b: any, i: number) => (
                  <div key={i} className={cn(
                    'p-3 rounded-xl border flex gap-3',
                    b.severity === 'high' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'
                  )}>
                    <AlertTriangle size={16} className={b.severity === 'high' ? 'text-red-400 shrink-0 mt-0.5' : 'text-amber-400 shrink-0 mt-0.5'} />
                    <div>
                      <p className="text-xs font-bold text-slate-200">{b.node_label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{b.reason}</p>
                      <p className="text-[11px] text-slate-500 mt-1"><strong>Impact:</strong> {b.impact}</p>
                      <p className="text-[11px] text-emerald-400 mt-0.5"><strong>Fix:</strong> {b.mitigation}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'nodes' && (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="border-b border-white/5 text-slate-500">
                    <th className="text-left py-2 px-2 font-medium">Node</th>
                    <th className="text-right py-2 px-2 font-medium">Throughput</th>
                    <th className="text-right py-2 px-2 font-medium">Avg Latency</th>
                    <th className="text-right py-2 px-2 font-medium">P95 Latency</th>
                    <th className="text-right py-2 px-2 font-medium">Error Rate</th>
                    <th className="text-right py-2 px-2 font-medium">Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(nodeMetrics).map(([nodeId, metrics]: [string, any]) => (
                    <tr key={nodeId} className="border-b border-white/5 hover:bg-white/[0.02]">
                      <td className="py-2 px-2 text-slate-300 font-medium">{nodeId}</td>
                      <td className="py-2 px-2 text-right text-slate-300">{(metrics.avg_throughput || 0).toFixed(0)} req/s</td>
                      <td className="py-2 px-2 text-right text-slate-300">{(metrics.avg_latency || 0).toFixed(1)} ms</td>
                      <td className="py-2 px-2 text-right text-slate-300">{(metrics.p95_latency || 0).toFixed(1)} ms</td>
                      <td className={cn('py-2 px-2 text-right', (metrics.avg_error_rate || 0) > 0.01 ? 'text-red-400' : 'text-slate-300')}>
                        {((metrics.avg_error_rate || 0) * 100).toFixed(2)}%
                      </td>
                      <td className={cn('py-2 px-2 text-right', (metrics.avg_utilization || 0) > 0.85 ? 'text-red-400' : (metrics.avg_utilization || 0) > 0.7 ? 'text-amber-400' : 'text-slate-300')}>
                        {((metrics.avg_utilization || 0) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'cost' && (
            <div>
              {costItems.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">No cost data available</p>
              ) : (
                <>
                  <div className="space-y-1.5 mb-4">
                    {costItems.map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                        <div>
                          <p className="text-xs font-medium text-slate-200">{item.component_label}</p>
                          <p className="text-[11px] text-slate-500">{item.resource_description}</p>
                        </div>
                        <span className="text-xs font-bold text-slate-200">${item.monthly_cost.toFixed(2)}/mo</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-blue-500/5 border border-blue-500/20">
                    <span className="text-xs font-bold text-blue-300">Estimated Monthly Total</span>
                    <span className="text-sm font-extrabold text-white">${(cost?.total_monthly || 0).toFixed(2)}/mo</span>
                  </div>
                  <p className="text-[10px] text-slate-600 mt-2 text-center">{cost?.disclaimer || 'Approximate pricing for estimation purposes only.'}</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, icon, highlight }: { label: string; value: string; icon: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={cn(
      'p-3 rounded-xl border',
      highlight ? 'bg-red-500/5 border-red-500/20' : 'bg-white/[0.02] border-white/5'
    )}>
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-bold text-slate-100">{value}</p>
    </div>
  );
}
