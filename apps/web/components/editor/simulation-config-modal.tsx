import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { useSimulationStore } from '../../stores/simulation-store';
import { useProjectStore } from '../../stores/project-store';
import { useEditorStore } from '../../stores/editor-store';
import { useRouter } from 'next/navigation';
import { Play, Settings2, X, AlertTriangle } from 'lucide-react';

export function SimulationConfigModal({ onClose, projectId }: { onClose: () => void, projectId: string }) {
  const startSimulation = useSimulationStore(s => s.startSimulation);
  const validateProject = useProjectStore(s => s.validateProject);
  const router = useRouter();
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const [trafficPattern, setTrafficPattern] = useState<'constant' | 'spike' | 'ramp'>('constant');
  const [duration, setDuration] = useState<number>(60);
  const [rate, setRate] = useState<number>(1000);

  const handleStart = async () => {
    if (duration <= 0 || rate <= 0) {
      setValidationError("Duration and rate must be greater than 0.");
      return;
    }

    setIsValidating(true);
    setValidationError(null);
    try {
      const arch = useEditorStore.getState().getSerializableArchitecture(); 
      if (!arch.nodes || arch.nodes.length === 0) { 
        setValidationError('Cannot run simulation...add at least one component to your architecture.'); 
        setIsValidating(false); 
        return; 
      }

      // Validate first
      const val = await validateProject(projectId);
      if (!val.valid) {
        setValidationError(val.errors.map((e: any) => e.message).join("\n"));
        setIsValidating(false);
        return;
      }

      const simId = await startSimulation(projectId, { trafficPattern, duration, rate });
      router.push(`/simulations/${simId}`);
      onClose();
    } catch (e: any) {
      setValidationError(e.message || "Failed to start simulation.");
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
      <div className="bg-[#0a0a0a] border border-white/10 rounded-[2rem] w-full max-w-md shadow-2xl scale-in-95 duration-300 text-slate-100 relative overflow-hidden">
        
        {/* Glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none translate-x-1/2 -translate-y-1/2" />

        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors z-10"
        >
          <X size={20} />
        </button>

        <div className="p-8 relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Settings2 size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Run Simulation</h2>
              <p className="text-xs text-slate-400 mt-0.5">Configure load testing parameters</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <Select 
                label="Traffic Pattern"
                value={trafficPattern} 
                onChange={(e) => setTrafficPattern(e.target.value as any)}
                className="w-full bg-white/5 border-white/10 rounded-xl text-sm"
              >
                <option value="constant">Constant Load</option>
                <option value="spike">Sudden Spike</option>
                <option value="ramp">Gradual Ramp</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input 
                label="Duration (s)"
                type="number" 
                value={duration} 
                onChange={(e) => setDuration(Number(e.target.value))} 
                className="bg-white/5 border-white/10 rounded-xl text-sm font-medium"
              />
              <Input 
                label="Requests / sec"
                type="number" 
                value={rate} 
                onChange={(e) => setRate(Number(e.target.value))} 
                className="bg-white/5 border-white/10 rounded-xl text-sm font-medium"
              />
            </div>
          </div>

          {validationError && (
            <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-start">
              <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-200 leading-relaxed whitespace-pre-wrap">
                {validationError}
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/10 flex justify-end gap-3">
            <Button 
              variant="ghost" 
              onClick={onClose} 
              disabled={isValidating}
              className="text-sm text-slate-400 hover:text-white hover:bg-white/10 rounded-xl px-5"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleStart} 
              disabled={isValidating}
              className="bg-white hover:bg-slate-200 text-black text-sm font-bold rounded-xl px-6 gap-2 shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all"
            >
              {isValidating ? (
                <>Validating...</>
              ) : (
                <><Play size={16} fill="currentColor" /> Start Run</>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
