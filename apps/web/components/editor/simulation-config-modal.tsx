import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { useEditorStore } from '../../stores/editor-store';
import { projectsApi } from '../../lib/api-services';
import { Play, Settings2, X, AlertTriangle, Loader2, Radio } from 'lucide-react';

interface SimulationConfigModalProps {
  onClose: () => void;
  projectId: string;
  onResults: (results: any, cost: any) => void;
}

export function SimulationConfigModal({ onClose, projectId, onResults }: SimulationConfigModalProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nodes = useEditorStore((s) => s.nodes);
  const archSettings = useEditorStore((s) => s.architectureSettings);
  const clientNode = nodes.find(
    (n) => n.data?.componentType === 'client' || n.type === 'client'
  );
  const clientConfig = (clientNode?.data?.config as Record<string, any>) || {};
  const tp = (archSettings?.trafficPattern as Record<string, any>) || {};

  const [trafficPattern, setTrafficPattern] = useState<'constant' | 'spike' | 'ramp' | 'burst'>(
    (clientConfig.trafficPattern as any) || (tp.type as any) || 'constant'
  );
  const [duration, setDuration] = useState<number>(
    typeof clientConfig.duration === 'number'
      ? clientConfig.duration
      : typeof archSettings?.duration === 'number'
      ? archSettings.duration
      : 60
  );
  const [rate, setRate] = useState<number>(
    typeof clientConfig.requestsPerSecond === 'number'
      ? clientConfig.requestsPerSecond
      : typeof tp.rate === 'number'
      ? tp.rate
      : 1000
  );
  const [peakRate, setPeakRate] = useState<number>(
    typeof tp.spike_rate === 'number'
      ? tp.spike_rate
      : typeof tp.burst_rate === 'number'
      ? tp.burst_rate
      : typeof tp.end_rate === 'number'
      ? tp.end_rate
      : Math.max(rate * 3, 3000)
  );
  const [seed, setSeed] = useState<number>(
    typeof archSettings?.seed === 'number' ? archSettings.seed : 42
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRunning) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isRunning, onClose]);

  const handleStart = async () => {
    if (duration <= 0 || rate <= 0) {
      setError('Duration and rate must be greater than 0.');
      return;
    }

    setIsRunning(true);
    setError(null);

    try {
      if (clientNode) {
        useEditorStore.getState().updateNodeConfig(clientNode.id, {
          requestsPerSecond: rate,
          trafficPattern,
          duration,
        });
      }

      const simPayload: Record<string, any> = {
        trafficPattern,
        duration,
        rate,
        seed,
      };
      if (trafficPattern === 'ramp') {
        simPayload.start_rate = rate;
        simPayload.end_rate = peakRate;
      } else if (trafficPattern === 'spike') {
        simPayload.base_rate = rate;
        simPayload.spike_rate = peakRate;
        simPayload.spike_at = Math.round(duration / 2);
      } else if (trafficPattern === 'burst') {
        simPayload.base_rate = rate;
        simPayload.burst_rate = peakRate;
        simPayload.burst_duration = Math.max(2, Math.round(duration * 0.15));
        simPayload.burst_interval = Math.max(10, Math.round(duration * 0.4));
      }

      useEditorStore.getState().setArchitectureSettings({
        trafficPattern: { type: trafficPattern, ...simPayload },
        duration,
        seed,
      });

      const arch = useEditorStore.getState().getSerializableArchitecture();
      if (!arch.nodes || arch.nodes.length === 0) {
        setError('Cannot run simulation — add at least one component to your architecture.');
        setIsRunning(false);
        return;
      }

      await projectsApi.update(projectId, { architecture: arch });
      useEditorStore.getState().markSaved();

      const data = await projectsApi.simulate(projectId, simPayload);
      onResults(data.simulation, data.cost);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to run simulation.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Run Load Simulation"
      onClick={() => { if (!isRunning) onClose(); }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#11131a] border border-slate-200 dark:border-[#1e2330] rounded-2xl w-full max-w-md shadow-2xl text-slate-800 dark:text-zinc-100 relative overflow-hidden animate-in zoom-in-95 duration-150"
      >
        <button
          onClick={onClose}
          disabled={isRunning}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-colors z-10"
        >
          <X size={16} />
        </button>

        <div className="p-6 relative z-10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-200">
              <Settings2 size={17} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">Run Load Simulation</h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Configure synthetic load parameters</p>
            </div>
          </div>

          {clientNode ? (
            <div className="mb-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-xs text-blue-700 dark:text-blue-300">
              <Radio size={13} className="text-blue-500 dark:text-blue-400 animate-pulse shrink-0" />
              <span className="text-[11px]">
                Linked to <strong>{String(clientNode.data?.label || 'Web Client')}</strong>. Synchronized with canvas specs.
              </span>
            </div>
          ) : (
            <div className="mb-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle size={13} className="text-amber-500 dark:text-amber-400 shrink-0" />
              <span className="text-[11px]">
                No Client node on canvas. Ingress traffic will route to upstream services.
              </span>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Select
                label="Traffic Pattern"
                value={trafficPattern}
                onChange={(e) => setTrafficPattern(e.target.value as any)}
                className="w-full bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-900 dark:text-slate-100 rounded-lg text-xs"
              >
                <option value="constant">Constant Load</option>
                <option value="ramp">Gradual Ramp (Start → Peak)</option>
                <option value="spike">Sudden Spike (Mid-timeline peak)</option>
                <option value="burst">Periodic Burst (Repeating waves)</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Duration (s)"
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-900 dark:text-slate-100 rounded-lg text-xs font-mono"
              />
              <Input
                label={trafficPattern === 'constant' ? 'Requests / sec' : 'Base Rate (req/s)'}
                type="number"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-900 dark:text-slate-100 rounded-lg text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {trafficPattern !== 'constant' && (
                <Input
                  label={trafficPattern === 'ramp' ? 'End Rate (req/s)' : 'Peak / Burst Rate (req/s)'}
                  type="number"
                  value={peakRate}
                  onChange={(e) => setPeakRate(Number(e.target.value))}
                  className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-900 dark:text-slate-100 rounded-lg text-xs font-mono"
                />
              )}
              <Input
                label="Random Seed"
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-900 dark:text-slate-100 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex gap-2.5 items-start">
              <AlertTriangle size={14} className="text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs text-red-700 dark:text-red-300 leading-relaxed whitespace-pre-wrap">{error}</div>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-[#1e2330] flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={isRunning}
              className="text-xs text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800/60 rounded-lg px-4 h-8"
            >
              Cancel
            </Button>
            <Button
              onClick={handleStart}
              disabled={isRunning}
              className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-semibold rounded-lg px-4 h-8 gap-1.5 transition-colors shadow-sm"
            >
              {isRunning ? (
                <><Loader2 size={13} className="animate-spin" /> Simulating...</>
              ) : (
                <><Play size={12} fill="currentColor" /> Start Run</>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
