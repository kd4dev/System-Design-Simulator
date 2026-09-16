'use client';
import React, { useMemo, useState } from 'react';
import { Simulation, SimulationResult } from '../../types/api';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  XOctagon, 
  ArrowRight, 
  Download, 
  Layers, 
  Flame,
  Award,
  Minus
} from 'lucide-react';
import Link from 'next/link';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { reportsApi } from '../../lib/api-services';

const SCENARIO_COLORS = ['#3b82f6', '#10b981', '#a855f7', '#f59e0b'];

export interface SimulationWithResult {
  simulation: Simulation;
  result: SimulationResult | null;
}

interface ScenarioComparisonProps {
  scenarios: SimulationWithResult[];
  onRemoveScenario?: (id: string) => void;
}

export function ScenarioComparison({ scenarios, onRemoveScenario }: ScenarioComparisonProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'charts' | 'bottlenecks'>('overview');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Extract metrics for comparison
  const metricsComparison = useMemo(() => {
    if (!scenarios.length) return [];

    const rows = [
      { key: 'total_requests', label: 'Total Requests', unit: '', lowerIsBetter: false },
      { key: 'avg_throughput', label: 'Average Throughput', unit: ' req/s', lowerIsBetter: false },
      { key: 'peak_throughput', label: 'Peak Throughput', unit: ' req/s', lowerIsBetter: false },
      { key: 'avg_latency', label: 'Average Latency', unit: ' ms', lowerIsBetter: true },
      { key: 'p95_latency', label: 'p95 Latency', unit: ' ms', lowerIsBetter: true },
      { key: 'p99_latency', label: 'p99 Latency', unit: ' ms', lowerIsBetter: true },
      { key: 'overall_error_rate', label: 'Error Rate', unit: '%', isPercentage: true, lowerIsBetter: true },
      { key: 'bottleneck_count', label: 'Bottlenecks Detected', unit: '', isBottleneck: true, lowerIsBetter: true },
    ];

    return rows.map((row) => {
      const values = scenarios.map((s) => {
        if (!s.result) return null;
        if (row.isBottleneck) {
          return s.result.bottlenecks?.length ?? 0;
        }
        const val = s.result.summary_metrics?.[row.key];
        if (typeof val === 'number') {
          return row.isPercentage ? val * 100 : val;
        }
        return null;
      });

      const validNumbers = values.filter((v): v is number => typeof v === 'number');
      const minVal = validNumbers.length ? Math.min(...validNumbers) : null;
      const maxVal = validNumbers.length ? Math.max(...validNumbers) : null;

      return {
        ...row,
        values,
        minVal,
        maxVal,
      };
    });
  }, [scenarios]);

  // Merge time series data by timestamp
  const { throughputTimeSeries, latencyTimeSeries } = useMemo(() => {
    const timestampMap: Record<number, Record<string, number>> = {};

    scenarios.forEach((s, idx) => {
      const series = s.result?.time_series || [];

      series.forEach((snap) => {
        const roundedTs = Math.round(snap.timestamp * 10) / 10;
        if (!timestampMap[roundedTs]) {
          timestampMap[roundedTs] = { timestamp: roundedTs };
        }
        timestampMap[roundedTs][`throughput_${idx}`] = Math.round(snap.throughput || 0);
        timestampMap[roundedTs][`latency_${idx}`] = Math.round((snap.avg_latency || 0) * 10) / 10;
        timestampMap[roundedTs][`error_${idx}`] = Math.round((snap.error_rate || 0) * 1000) / 10;
      });
    });

    const sortedData = Object.values(timestampMap).sort((a, b) => a.timestamp - b.timestamp);
    return {
      throughputTimeSeries: sortedData,
      latencyTimeSeries: sortedData,
    };
  }, [scenarios]);

  const handleDownloadPdf = async (simId: string) => {
    setDownloadingId(simId);
    try {
      await reportsApi.downloadPdf(simId);
    } catch (e: any) {
      alert(e.message || 'Failed to generate PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  if (scenarios.length === 0) {
    return (
      <div className="text-center py-20 bg-slate-900/30 rounded-2xl border border-dashed border-slate-800">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto mb-4">
          <Layers size={24} />
        </div>
        <h3 className="text-lg font-bold text-slate-200 mb-1">No Simulation Scenarios Selected</h3>
        <p className="text-slate-400 text-xs max-w-sm mx-auto mb-4">
          Select at least two simulation runs from the list above to compare their performance side-by-side.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Scenario header pills */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {scenarios.map((s, idx) => {
          const color = SCENARIO_COLORS[idx % SCENARIO_COLORS.length];
          const isPending = s.simulation.status === 'running' || s.simulation.status === 'queued';

          return (
            <Card 
              key={s.simulation.id} 
              className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl relative overflow-hidden"
            >
              <div 
                className="absolute top-0 left-0 w-full h-1" 
                style={{ backgroundColor: color }} 
              />
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span 
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: color }} 
                    />
                    <h4 className="font-semibold text-sm text-slate-200 truncate" title={s.simulation.name}>
                      {s.simulation.name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="capitalize">{s.simulation.config?.trafficType || 'constant'}</span>
                    <span>•</span>
                    <span>{s.simulation.config?.rate || 1000} req/s</span>
                  </div>
                </div>
                {onRemoveScenario && (
                  <button
                    onClick={() => onRemoveScenario(s.simulation.id)}
                    className="text-slate-500 hover:text-red-400 transition-colors p-1"
                    title="Remove from comparison"
                  >
                    <Minus size={14} />
                  </button>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className={`inline-flex items-center gap-1 font-medium capitalize ${
                  s.simulation.status === 'completed' ? 'text-emerald-400' :
                  isPending ? 'text-amber-400' : 'text-red-400'
                }`}>
                  {s.simulation.status === 'completed' && <CheckCircle2 size={12} />}
                  {isPending && <Clock size={12} className="animate-spin" />}
                  {s.simulation.status === 'failed' && <XOctagon size={12} />}
                  {s.simulation.status}
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-slate-400 hover:text-white"
                    onClick={() => handleDownloadPdf(s.simulation.id)}
                    disabled={downloadingId === s.simulation.id || s.simulation.status !== 'completed'}
                  >
                    <Download size={12} />
                  </Button>
                  <Link
                    href={`/simulations/${s.simulation.id}`}
                    className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
                  >
                    Details <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'overview'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Metrics Comparison Table
        </button>
        <button
          onClick={() => setActiveTab('charts')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'charts'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Overlaid Performance Charts
        </button>
        <button
          onClick={() => setActiveTab('bottlenecks')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'bottlenecks'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Bottlenecks & Saturation
        </button>
      </div>

      {/* Overview Table */}
      {activeTab === 'overview' && (
        <Card className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-6 font-semibold">Key Metric</th>
                  {scenarios.map((s, idx) => (
                    <th key={s.simulation.id} className="py-3 px-6 font-semibold">
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-2.5 h-2.5 rounded-full" 
                          style={{ backgroundColor: SCENARIO_COLORS[idx % SCENARIO_COLORS.length] }} 
                        />
                        <span className="truncate max-w-[160px]">{s.simulation.name}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono text-xs">
                {metricsComparison.map((metric) => (
                  <tr key={metric.key} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-6 font-sans text-slate-300 font-medium text-xs">
                      {metric.label}
                    </td>
                    {metric.values.map((val, idx) => {
                      if (val === null) {
                        return (
                          <td key={idx} className="py-3.5 px-6 text-slate-600">
                            N/A
                          </td>
                        );
                      }

                      const isBest = metric.lowerIsBetter
                        ? metric.minVal !== null && val === metric.minVal && metric.minVal !== metric.maxVal
                        : metric.maxVal !== null && val === metric.maxVal && metric.minVal !== metric.maxVal;

                      const formattedVal = val.toLocaleString(undefined, { maximumFractionDigits: 1 }) + metric.unit;

                      return (
                        <td key={idx} className="py-3.5 px-6">
                          <div className="flex items-center gap-2">
                            <span className={isBest ? 'text-emerald-400 font-bold' : ''}>
                              {formattedVal}
                            </span>
                            {isBest && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                <Award size={10} /> Best
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Overlaid Charts */}
      {activeTab === 'charts' && (
        <div className="space-y-6">
          {/* Throughput Overlay */}
          <Card className="p-6 bg-slate-900/60 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <TrendingUp size={16} className="text-blue-400" />
                  Comparative Throughput (Requests / Second)
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">RPS trajectory across duration for each configuration</p>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={throughputTimeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="timestamp" stroke="#64748b" tickFormatter={(t) => `${t}s`} />
                  <YAxis stroke="#64748b" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    formatter={(val: any, name: any) => {
                      const idx = parseInt(String(name).split('_')[1] || '0', 10);
                      const simName = scenarios[idx]?.simulation.name || `Run ${idx + 1}`;
                      return [`${val} req/s`, simName];
                    }}
                  />
                  <Legend 
                    formatter={(value: string) => {
                      const idx = parseInt(value.split('_')[1] || '0', 10);
                      return scenarios[idx]?.simulation.name || `Run ${idx + 1}`;
                    }}
                  />
                  {scenarios.map((s, idx) => (
                    <Line 
                      key={s.simulation.id}
                      type="monotone" 
                      dataKey={`throughput_${idx}`} 
                      stroke={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]} 
                      strokeWidth={2}
                      dot={false}
                      name={`throughput_${idx}`}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Latency Overlay */}
          <Card className="p-6 bg-slate-900/60 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <Clock size={16} className="text-purple-400" />
                  Comparative Average Latency (ms)
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">Response latency profile comparison across time</p>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latencyTimeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="timestamp" stroke="#64748b" tickFormatter={(t) => `${t}s`} />
                  <YAxis stroke="#64748b" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    formatter={(val: any, name: any) => {
                      const idx = parseInt(String(name).split('_')[1] || '0', 10);
                      const simName = scenarios[idx]?.simulation.name || `Run ${idx + 1}`;
                      return [`${val} ms`, simName];
                    }}
                  />
                  <Legend 
                    formatter={(value: string) => {
                      const idx = parseInt(value.split('_')[1] || '0', 10);
                      return scenarios[idx]?.simulation.name || `Run ${idx + 1}`;
                    }}
                  />
                  {scenarios.map((s, idx) => (
                    <Line 
                      key={s.simulation.id}
                      type="monotone" 
                      dataKey={`latency_${idx}`} 
                      stroke={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]} 
                      strokeWidth={2}
                      dot={false}
                      name={`latency_${idx}`}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Bottlenecks Comparison */}
      {activeTab === 'bottlenecks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {scenarios.map((s, idx) => {
            const color = SCENARIO_COLORS[idx % SCENARIO_COLORS.length];
            const bottlenecks = s.result?.bottlenecks || [];

            return (
              <Card 
                key={s.simulation.id} 
                className="p-6 bg-slate-900/60 border border-slate-800 rounded-xl flex flex-col"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-800">
                  <span 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: color }} 
                  />
                  <h4 className="font-semibold text-slate-200 text-sm truncate flex-1">
                    {s.simulation.name}
                  </h4>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                    {bottlenecks.length} {bottlenecks.length === 1 ? 'Issue' : 'Issues'}
                  </span>
                </div>

                {bottlenecks.length === 0 ? (
                  <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-dashed border-slate-800/80 flex-1 flex flex-col items-center justify-center">
                    <CheckCircle2 size={24} className="text-emerald-400 mb-2" />
                    <p className="text-xs font-semibold text-slate-300">Zero System Bottlenecks</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Architecture handled target workload within acceptable capacity and latency thresholds.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 flex-1 overflow-y-auto max-h-96 pr-1">
                    {bottlenecks.map((b, bIdx) => (
                      <div 
                        key={bIdx}
                        className="p-3.5 bg-slate-950/60 border border-slate-800/80 rounded-lg text-xs"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-200">{b.node_label || b.node_id}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                            b.severity === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                            b.severity === 'high' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                            'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}>
                            {b.severity}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[11px] mb-2">{b.reason}</p>
                        <div className="p-2 bg-slate-900/80 rounded border border-slate-800 text-[11px] text-slate-300">
                          <span className="text-blue-400 font-medium">Mitigation: </span>
                          {b.mitigation}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}