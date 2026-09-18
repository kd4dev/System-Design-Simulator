'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { projectsApi } from '../../../../lib/api-services';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';

export default function EditorPage({ params }: { params?: Promise<{ id: string }> }) {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const [showSimModal, setShowSimModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [project, setProject] = useState<any>(null);
  const loadedRef = useRef(false);

  // Left & Right Sidebar Toggle States
  const [isLeftOpen, setIsLeftOpen] = useState(true);
  const [isRightOpen, setIsRightOpen] = useState(true);

  // Auto-expand Inspector on node selection
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  useEffect(() => {
    if (selectedNodeId) {
      setIsRightOpen(true);
    }
  }, [selectedNodeId]);

  // Simulation results state
  const [simResults, setSimResults] = useState<any>(null);
  const [simCost, setSimCost] = useState<any>(null);

  // Hook for autosave and shortcuts
  const { saveNow } = useAutoSave(id);
  useKeyboardShortcuts(saveNow);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        setIsInitializing(true);
        const data = await projectsApi.get(id);
        if (mounted) {
          setProject(data);
          useProjectStore.getState().setCurrentProject(data);
          if (!loadedRef.current && data.architecture) {
            useEditorStore.getState().loadArchitecture(data.architecture);
            loadedRef.current = true;
          }
        }
      } catch (err) {
        console.error('Failed to load project:', err);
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

  if (isInitializing || !project) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-slate-950 text-slate-400">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium">Loading architecture workspace...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-slate-950">
      <EditorToolbar
        projectName={project.name}
        projectId={id}
        onSimulate={() => setShowSimModal(true)}
        onSaveManual={saveNow}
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

            {/* Quick-open Floating Tab for Left Panel when collapsed */}
            {!isLeftOpen && (
              <button
                onClick={() => setIsLeftOpen(true)}
                className="absolute top-3 left-3 z-30 px-3 py-1.5 rounded-xl bg-[#0a0e1a]/95 hover:bg-[#141c32] border border-blue-500/30 text-blue-300 hover:text-white text-xs flex items-center gap-1.5 backdrop-blur-md transition-all shadow-xl hover:scale-105"
                title="Expand Component Palette"
              >
                <PanelLeftOpen size={14} className="text-blue-400" />
                <span className="font-semibold text-[11px]">Components</span>
              </button>
            )}

            {/* Quick-open Floating Tab for Right Panel when collapsed */}
            {!isRightOpen && (
              <button
                onClick={() => setIsRightOpen(true)}
                className="absolute top-3 right-32 z-30 px-3 py-1.5 rounded-xl bg-[#0a0e1a]/95 hover:bg-[#141c32] border border-purple-500/30 text-purple-300 hover:text-white text-xs flex items-center gap-1.5 backdrop-blur-md transition-all shadow-xl hover:scale-105"
                title="Expand Properties Inspector"
              >
                <PanelRightOpen size={14} className="text-purple-400" />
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