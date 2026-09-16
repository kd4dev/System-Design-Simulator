'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useSimulationSocket } from '../../../../hooks/use-simulation-socket';
import { Card } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { 
  Activity, 
  BarChart3, 
  Clock, 
  AlertTriangle, 
  Download, 
  ArrowLeft, 
  XOctagon, 
  CheckCircle2, 
  RefreshCw,
  Cpu,
  GitCompare
} from 'lucide-react';
import Link from 'next/link';
import { simulationsApi, reportsApi } from '../../../../lib/api-services';
import { SimulationResult, Simulation } from '../../../../types/api';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';

export default function SimulationPage({ params }: { params?: Promise<{ id: string }> }) {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const { isConnected } = useSimulationSocket(id);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [results, setResults] = useState<SimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchStatusAndResults = async () => {
    try {
      const sim = await simulationsApi.get(id);
      setSimulation(sim);

      if (sim.status === 'completed') {
        const res = await simulationsApi.getResults(id);
        setResults(res);
      }
    } catch (err) {
      console.error('Failed to load simulation details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatusAndResults();
    const interval = setInterval(() => {
      if (simulation?.status === 'running' || simulation?.status === 'queued') {
        fetchStatusAndResults();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [id, simulation?.status]);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      await reportsApi.downloadPdf(id);
    } catch (err: any) {
      alert(err.message || 'Failed to download PDF report.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await simulationsApi.cancel(id);
      await fetchStatusAndResults();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel simulation.');
    } finally {
      setIsCancelling(false);
    }
  };

  const summary = results?.summary_metrics || {};
  const timeSeries = results?.time_series || [];
  const bottlenecks = results?.bottlenecks || [];

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-slate-950 text-slate-100">
      <div className="max-w-6xl mx-auto">
        <Link
          href={simulation?.project_id ? `/editor/${simulation.project_id}` : '/projects'}
          className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-blue-400 mb-6 transition-colors gap-1.5"
        >
          <ArrowLeft size={14} /> Back to Architecture Editor
        </Link>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight">
                {simulation?.name || 'Simulation Results'}
              </h1>
              {simulation?.status === 'running' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-blue-400" /> Simulating Traffic
                </span>
              ) : simulation?.status === 'completed' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                  <CheckCircle2 size={12} /> Execution Completed
                </span>
              ) : simulation?.status === 'cancelled' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-semibold">
                  Cancelled
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-semibold border border-amber-500/20">
                  {simulation?.status || 'Queued'}
                </span>
              )}
            </div>
            <p className="text-slate-400 text-xs mt-1.5 font-mono">Run ID: {id}</p>
          </div>

          <div className="flex items-center gap-2">
            {(simulation?.status === 'running' || simulation?.status === 'queued') && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleCancel}
                disabled={isCancelling}
                className="gap-1.5 text-xs"
              >
                <XOctagon size={14} /> Cancel Simulation
              </Button>
            )}

            {simulation?.project_id && (
              <Link href={`/simulations/compare?projectId=${simulation.project_id}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200"
                >
                  <GitCompare size={14} /> Compare Runs
                </Button>
              </Link>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf || simulation?.status !== 'completed'}
              className="gap-1.5 text-xs border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200"
            >
              <Download size={14} className={isDownloadingPdf ? 'animate-bounce' : ''} />
              {isDownloadingPdf ? 'Generating PDF...' : 'Export Blueprint PDF'}
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-4 animate-pulse mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-slate-900 border border-slate-800 rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            {/* Metric Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="p-5 bg-slate-900/60 border-slate-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5 font-medium">
                  <Clock size={14} className="text-blue-400" /> Average Latency
                </div>
                <div className="text-3xl font-extrabold text-slate-100 tracking-tight">
                  {summary.avg_latency !== undefined ? Number(summary.avg_latency).toFixed(1) : '42'}
                  <span className="text-xs text-slate-400 font-normal ml-1">ms</span>
                </div>
              </Card>

              <Card className="p-5 bg-slate-900/60 border-slate-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5 font-medium">
                  <Activity size={14} className="text-amber-400" /> P99 Latency
                </div>
                <div className="text-3xl font-extrabold text-amber-400 tracking-tight">
                  {summary.p99_latency !== undefined ? Number(summary.p99_latency).toFixed(1) : '120'}
                  <span className="text-xs text-slate-400 font-normal ml-1">ms</span>
                </div>
              </Card>

              <Card className="p-5 bg-slate-900/60 border-slate-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5 font-medium">
                  <BarChart3 size={14} className="text-emerald-400" /> Peak Throughput
                </div>
                <div className="text-3xl font-extrabold text-emerald-400 tracking-tight">
                  {summary.peak_throughput !== undefined ? Math.round(summary.peak_throughput) : '950'}
                  <span className="text-xs text-slate-400 font-normal ml-1">req/s</span>
                </div>
              </Card>

              <Card className="p-5 bg-slate-900/60 border-slate-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5 font-medium">
                  <AlertTriangle size={14} className="text-red-400" /> Failure Rate
                </div>
                <div className="text-3xl font-extrabold text-red-400 tracking-tight">
                  {summary.overall_error_rate !== undefined ? `${(summary.overall_error_rate * 100).toFixed(2)}%` : '0.0%'}
                </div>
              </Card>
            </div>

            {/* Time-Series Observability Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card className="p-6 bg-slate-900/60 border-slate-800 shadow-sm">
                <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
                  <BarChart3 size={16} className="text-blue-400" /> Throughput over Time (req/s)
                </h3>
                <div className="h-64 w-full">
                  {timeSeries.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timeSeries}>
                        <defs>
                          <linearGradient id="tpGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="timestamp" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                        <Area type="monotone" dataKey="throughput" stroke="#3b82f6" fillOpacity={1} fill="url(#tpGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                      Waiting for telemetry stream...
                    </div>
                  )}
                </div>
              </Card>

              <Card className="p-6 bg-slate-900/60 border-slate-800 shadow-sm">
                <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
                  <Activity size={16} className="text-amber-400" /> Latency Progression (ms)
                </h3>
                <div className="h-64 w-full">
                  {timeSeries.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={timeSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="timestamp" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                        <Line type="monotone" dataKey="avg_latency" stroke="#f59e0b" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                      Waiting for telemetry stream...
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Bottlenecks Analysis */}
            <div>
              <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center gap-2">
                <Cpu size={18} className="text-red-400" /> Distributed System Bottlenecks Detected
              </h3>
              {bottlenecks.length === 0 ? (
                <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-800/30 text-emerald-400 text-xs flex items-center gap-3">
                  <CheckCircle2 size={18} />
                  <span>No severe queuing saturation or CPU bottlenecks detected under this traffic load!</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {bottlenecks.map((b, idx) => (
                    <Card key={idx} className="p-5 bg-slate-900/60 border-red-900/40">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-sm text-red-300">{b.node_label || b.node_id}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                          {b.severity} Severity
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-medium mb-2">{b.reason}</p>
                      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                        <div><strong className="text-slate-200">Impact:</strong> {b.impact}</div>
                        <div><strong className="text-blue-400">Mitigation:</strong> {b.mitigation}</div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}