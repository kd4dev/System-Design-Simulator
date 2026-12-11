'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { simulationsApi } from '../../lib/api-services';
import { Simulation, SimulationResult } from '../../types/api';
import { Button } from '../ui/button';
import { X, History, GitCompare, Play, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SimulationHistoryModalProps {
  projectId: string;
  onClose: () => void;
  onLoadRun: (result: SimulationResult) => void;
}

export function SimulationHistoryModal({ projectId, onClose, onLoadRun }: SimulationHistoryModalProps) {
  const [runs, setRuns] = useState<Simulation[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compared, setCompared] = useState<Record<string, SimulationResult>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadingRunId, setLoadingRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await simulationsApi.listByProject(projectId);
      setRuns(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load simulation history');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleCompare = async (simId: string) => {
    if (selectedIds.includes(simId)) {
      setSelectedIds((prev) => prev.filter((id) => id !== simId));
      return;
    }
    const next = [...selectedIds.slice(-1), simId];
    setSelectedIds(next);

    if (!compared[simId]) {
      try {
        const res = await simulationsApi.getResults(simId);
        setCompared((prev) => ({ ...prev, [simId]: res }));
      } catch {
        // Ignore if run has no results
      }
    }
  };

  const handleOpenRun = async (simId: string) => {
    setLoadingRunId(simId);
    try {
      const res = compared[simId] || (await simulationsApi.getResults(simId));
      onLoadRun(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Results unavailable for this run.');
    } finally {
      setLoadingRunId(null);
    }
  };

  const runA = selectedIds[0] ? compared[selectedIds[0]] : null;
  const runB = selectedIds[1] ? compared[selectedIds[1]] : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Simulation History and Comparison"
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150"
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <History size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Simulation History &amp; Compare</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Select up to 2 runs to compare metrics side-by-side, or replay any past run</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle size={15} /> {error}
            </div>
          )}

          {runA && runB && (
            <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                <GitCompare size={14} /> Side-by-Side Comparison
              </div>
              <div className="grid grid-cols-4 gap-2 text-[11px] font-mono">
                <div className="text-slate-500 font-sans font-semibold">Metric</div>
                <div className="text-slate-700 dark:text-slate-300 font-semibold truncate">Run A</div>
                <div className="text-slate-700 dark:text-slate-300 font-semibold truncate">Run B</div>
                <div className="text-slate-500 font-sans font-semibold">Delta (B − A)</div>

                {[
                  {
                    label: 'Avg Throughput',
                    a: runA.summary_metrics?.avg_throughput || 0,
                    b: runB.summary_metrics?.avg_throughput || 0,
                    unit: ' req/s',
                  },
                  {
                    label: 'Avg Latency',
                    a: runA.summary_metrics?.avg_latency || 0,
                    b: runB.summary_metrics?.avg_latency || 0,
                    unit: ' ms',
                  },
                  {
                    label: 'P95 Latency',
                    a: runA.summary_metrics?.p95_latency || 0,
                    b: runB.summary_metrics?.p95_latency || 0,
                    unit: ' ms',
                  },
                  {
                    label: 'Error Rate',
                    a: (runA.summary_metrics?.overall_error_rate || 0) * 100,
                    b: (runB.summary_metrics?.overall_error_rate || 0) * 100,
                    unit: '%',
                  },
                ].map((row) => {
                  const diff = row.b - row.a;
                  return (
                    <React.Fragment key={row.label}>
                      <div className="text-slate-600 dark:text-slate-400 font-sans">{row.label}</div>
                      <div>{row.a.toFixed(1)}{row.unit}</div>
                      <div>{row.b.toFixed(1)}{row.unit}</div>
                      <div className={cn('font-bold', diff > 0 ? 'text-amber-500' : 'text-emerald-500')}>
                        {diff > 0 ? '+' : ''}{diff.toFixed(1)}{row.unit}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2">
              <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Loading past simulations...</span>
            </div>
          ) : runs.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">
              No simulation runs recorded for this project yet. Click <strong>Run Simulation</strong> to start your first run.
            </div>
          ) : (
            <div className="space-y-2">
              {runs.map((sim) => {
                const isSelected = selectedIds.includes(sim.id);
                return (
                  <div
                    key={sim.id}
                    className={cn(
                      'p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors',
                      isSelected
                        ? 'border-blue-500/40 bg-blue-50/40 dark:bg-blue-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className={sim.status === 'completed' ? 'text-emerald-500' : 'text-slate-400'} />
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{sim.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {sim.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                        {new Date(sim.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {sim.status === 'completed' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleCompare(sim.id)}
                            className="h-7 px-2.5 text-[11px] gap-1 border-slate-300 dark:border-slate-700"
                          >
                            <GitCompare size={11} />
                            {isSelected ? 'Selected' : 'Compare'}
                          </Button>
                          <Button
                            size="sm"
                            disabled={loadingRunId === sim.id}
                            onClick={() => handleOpenRun(sim.id)}
                            className="h-7 px-2.5 text-[11px] gap-1 bg-slate-900 text-white dark:bg-white dark:text-black"
                          >
                            <Play size={10} fill="currentColor" /> Replay
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <Button variant="outline" onClick={onClose} className="text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
