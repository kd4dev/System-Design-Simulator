'use client';
import React, { useState, useEffect } from 'react';
import { projectsApi } from '../../lib/api-services';
import { useEditorStore } from '../../stores/editor-store';
import { ValidationResult } from '../../types/api';
import { Button } from '../ui/button';
import { ShieldCheck, ShieldAlert, AlertTriangle, X, CheckCircle2, RefreshCw } from 'lucide-react';

interface ValidationModalProps {
  projectId: string;
  onClose: () => void;
  onProceedToSimulate?: () => void;
}

export function ValidationModal({ projectId, onClose, onProceedToSimulate }: ValidationModalProps) {
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runValidation = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Autosave first so backend validates latest state
      const arch = useEditorStore.getState().getSerializableArchitecture();
      await projectsApi.update(projectId, { architecture: arch });
      useEditorStore.getState().markSaved();

      const val = await projectsApi.validate(projectId);
      setResult(val);
    } catch (err: any) {
      setError(err.message || 'Validation request failed.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runValidation();
  }, [projectId]);

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              result?.valid 
                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
            }`}>
              {result?.valid ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Architecture Topology Validation</h2>
              <p className="text-xs text-slate-400">Verifying entry points, connectivity, and queuing invariants</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Checking graph connectivity and component parameters...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              {error}
            </div>
          ) : result ? (
            <div className="space-y-4">
              {/* Overall status banner */}
              {result.valid ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-300">Architecture is Simulation Ready</h4>
                    <p className="text-[11px] text-emerald-400/80 mt-0.5">
                      All nodes have valid routing paths and no blocking topology errors were detected.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-red-300">Topology Issues Detected</h4>
                    <p className="text-[11px] text-red-400/80 mt-0.5">
                      Fix the errors below before attempting to launch the traffic simulation engine.
                    </p>
                  </div>
                </div>
              )}

              {/* Errors list */}
              {result.errors.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-red-400">Blocking Errors</h5>
                  {result.errors.map((err, i) => (
                    <div key={i} className="p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-xs text-red-300">
                      <div className="font-semibold">{err.message}</div>
                      {err.suggestion && <div className="text-[11px] text-red-400/70 mt-1">{err.suggestion}</div>}
                    </div>
                  ))}
                </div>
              )}

              {/* Warnings list */}
              {result.warnings.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Warnings & Recommendations</h5>
                  {result.warnings.map((warn, i) => (
                    <div key={i} className="p-3 rounded-lg bg-amber-950/30 border border-amber-800/30 text-xs text-amber-300">
                      <div className="font-semibold">{warn.message}</div>
                      {warn.suggestion && <div className="text-[11px] text-amber-400/70 mt-1">{warn.suggestion}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={runValidation}
            disabled={isLoading}
            className="text-xs text-slate-400 hover:text-slate-200 gap-1.5"
          >
            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} /> Re-check
          </Button>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose} className="border-slate-800 text-xs">
              Close
            </Button>
            {result?.valid && onProceedToSimulate && (
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-xs text-white"
                onClick={() => {
                  onClose();
                  onProceedToSimulate();
                }}
              >
                Proceed to Simulation
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
