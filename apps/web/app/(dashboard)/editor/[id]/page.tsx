'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { ReactFlowProvider } from '@xyflow/react';
import { EditorCanvas } from '../../../../components/editor/editor-canvas';
import { ComponentPalette } from '../../../../components/editor/component-palette';
import { ConfigPanel } from '../../../../components/editor/config-panel';
import { EditorToolbar } from '../../../../components/editor/editor-toolbar';
import { SimulationConfigModal } from '../../../../components/editor/simulation-config-modal';
import { useKeyboardShortcuts } from '../../../../hooks/use-keyboard-shortcuts';
import { useAutoSave } from '../../../../hooks/use-auto-save';
import { useProjectStore } from '../../../../stores/project-store';
import { useEditorStore } from '../../../../stores/editor-store';
import { projectsApi } from '../../../../lib/api-services';

export default function EditorPage({ params }: { params?: Promise<{ id: string }> }) {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const [showSimModal, setShowSimModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [project, setProject] = useState<any>(null);
  const loadedRef = useRef(false);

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
      />
      <div className="flex flex-1 h-full min-h-0 overflow-hidden relative">
        <ReactFlowProvider>
          <ComponentPalette />
          <EditorCanvas />
          <ConfigPanel />
        </ReactFlowProvider>
      </div>
      {showSimModal && (
        <SimulationConfigModal 
          onClose={() => setShowSimModal(false)} 
          projectId={id} 
        />
      )}
    </div>
  );
}