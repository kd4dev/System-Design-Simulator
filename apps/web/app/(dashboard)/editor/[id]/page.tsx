'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ReactFlowProvider } from '@xyflow/react';
import { EditorCanvas } from '../../../../components/editor/editor-canvas';
import { ComponentPalette } from '../../../../components/editor/component-palette';
import { ConfigPanel } from '../../../../components/editor/config-panel';
import { EditorToolbar } from '../../../../components/editor/editor-toolbar';
import { SimulationConfigModal } from '../../../../components/editor/simulation-config-modal';
import { SimulationResultsPanel } from '../../../../components/editor/simulation-results-panel';
import { useKeyboardShortcuts } from '../../../../hooks/use-keyboard-shortcuts';
import { useAutoSave } from '../../../../hooks/use-auto-save';
import { useProjectStore } from '../../../../stores/project-store';
import { useEditorStore } from '../../../../stores/editor-store';
import { costApi, projectsApi } from '../../../../lib/api-services';
import { SimulationResult } from '../../../../types/api';
import { AlertCircle, PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { Button } from '../../../../components/ui/button';

export default function EditorPage() {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const [showSimModal, setShowSimModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [project, setProject] = useState<any>(null);
  const loadedRef = useRef(false);

  const [isLeftOpen, setIsLeftOpen] = useState(true);
  const [isRightOpen, setIsRightOpen] = useState(true);

  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const selectedEdgeId = useEditorStore((s) => s.selectedEdgeId);
  useEffect(() => {
    if (selectedNodeId || selectedEdgeId) {
      setIsRightOpen(true);
    }
  }, [selectedNodeId, selectedEdgeId]);

  const [simResults, setSimResults] = useState<any>(null);
  const [simCost, setSimCost] = useState<any>(null);

  const { saveNow } = useAutoSave(id);
  useKeyboardShortcuts(saveNow);

  useEffect(() => {
    const onSaveCmd = () => {
      saveNow();
    };
    window.addEventListener('sdsim:save', onSaveCmd);
    return () => window.removeEventListener('sdsim:save', onSaveCmd);
  }, [saveNow]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        setIsInitializing(true);
        setLoadError(null);
        const data = await projectsApi.get(id);
        if (mounted) {
          setProject(data);
          useProjectStore.getState().setCurrentProject(data);
          if (!loadedRef.current && data.architecture) {
            useEditorStore.getState().loadArchitecture(data.architecture);
            loadedRef.current = true;
          }
        }
      } catch (err: any) {
        console.error('Failed to load project:', err);
        if (mounted) {
          setLoadError(err?.message || 'Unable to load this architecture project.');
        }
      } finally {
        if (mounted) setIsInitializing(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleSimResults = useCallback((results: any, cost: any) => {
    setSimResults(results);
    setSimCost(cost);
  }, []);

  const handleLoadHistoricalResult = useCallback(async (result: SimulationResult) => {
    setSimResults(result);
    try {
      const arch = useEditorStore.getState().getSerializableArchitecture();
      const estimate = await costApi.estimate(arch, 'aws');
      setSimCost(estimate);
    } catch {
      setSimCost(null);
    }
  }, []);

  if (isInitializing) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium">Loading architecture workspace...</p>
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 p-6 text-center">
        <AlertCircle size={28} className="text-rose-500 mb-3" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">Project Unavailable</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mb-4">
          {loadError || 'This architecture could not be found or you do not have access.'}
        </p>
        <Link href="/projects">
          <Button variant="outline" size="sm" className="text-xs">
            Back to Projects
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
      <EditorToolbar
        projectName={project.name}
        projectId={id}
        onSimulate={() => setShowSimModal(true)}
        onSaveManual={saveNow}
        onLoadHistoricalResult={handleLoadHistoricalResult}
        isLeftOpen={isLeftOpen}
        onToggleLeft={() => setIsLeftOpen((prev) => !prev)}
        isRightOpen={isRightOpen}
        onToggleRight={() => setIsRightOpen((prev) => !prev)}
      />
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <ReactFlowProvider>
          {isLeftOpen && (
            <ComponentPalette onClose={() => setIsLeftOpen(false)} />
          )}

          <div className="flex-1 h-full min-w-0 relative">
            <EditorCanvas />

            {!isLeftOpen && (
              <button
                onClick={() => setIsLeftOpen(true)}
                className="absolute top-3 left-3 z-30 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#0a0e1a]/95 hover:bg-slate-50 dark:hover:bg-[#141c32] border border-blue-500/30 text-blue-600 dark:text-blue-300 hover:text-blue-800 dark:hover:text-white text-xs flex items-center gap-1.5 backdrop-blur-md transition-all shadow-xl hover:scale-105"
                title="Expand Component Palette"
              >
                <PanelLeftOpen size={14} className="text-blue-500 dark:text-blue-400" />
                <span className="font-semibold text-[11px]">Components</span>
              </button>
            )}

            {!isRightOpen && (
              <button
                onClick={() => setIsRightOpen(true)}
                className="absolute top-12 right-3 z-30 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#0a0e1a]/95 hover:bg-slate-50 dark:hover:bg-[#141c32] border border-purple-500/30 text-purple-600 dark:text-purple-300 hover:text-purple-800 dark:hover:text-white text-xs flex items-center gap-1.5 backdrop-blur-md transition-all shadow-xl hover:scale-105"
                title="Expand Properties Inspector"
              >
                <PanelRightOpen size={14} className="text-purple-500 dark:text-purple-400" />
                <span className="font-semibold text-[11px]">Inspector</span>
              </button>
            )}
          </div>

          {isRightOpen && (
            <ConfigPanel onClose={() => setIsRightOpen(false)} />
          )}
        </ReactFlowProvider>
      </div>
      {simResults && (
        <SimulationResultsPanel
          results={simResults}
          cost={simCost}
          onClose={() => { setSimResults(null); setSimCost(null); }}
        />
      )}
      {showSimModal && (
        <SimulationConfigModal
          onClose={() => setShowSimModal(false)}
          projectId={id}
          onResults={handleSimResults}
        />
      )}
    </div>
  );
}
