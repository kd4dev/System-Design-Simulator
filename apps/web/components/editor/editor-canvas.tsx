'use client';
import React, { useCallback, useRef, useState, useEffect } from 'react';
import { 
  ReactFlow, 
  MiniMap, 
  Controls, 
  Background, 
  BackgroundVariant, 
  ConnectionMode,
  useReactFlow 
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useShallow } from 'zustand/react/shallow';
import { useEditorStore } from '../../stores/editor-store';
import { useThemeStore } from '../../stores/theme-store';
import { ArchitectureNode } from './architecture-node';
import { TrafficEdge } from './traffic-edge';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import { ComponentType } from '../../types/editor';
import { Sparkles, HelpCircle, X, Workflow, Sliders, Play, Move, Layers, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

const nodeTypes = { custom: ArchitectureNode };
const edgeTypes = { traffic: TrafficEdge };

export function EditorCanvas() {
  const nodes = useEditorStore(useShallow((s) => s.nodes));
  const edges = useEditorStore(useShallow((s) => s.edges));
  const onNodesChange = useEditorStore((s) => s.onNodesChange);
  const onEdgesChange = useEditorStore((s) => s.onEdgesChange);
  const onConnect = useEditorStore((s) => s.onConnect);
  const selectNode = useEditorStore((s) => s.selectNode);
  const selectEdge = useEditorStore((s) => s.selectEdge);
  const addNode = useEditorStore((s) => s.addNode);

  const [isDragOver, setIsDragOver] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const dragCounter = useRef(0);

  useEffect(() => {
    if (!showHelpModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHelpModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHelpModal]);

  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDragEnter = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    dragCounter.current += 1;
    if (dragCounter.current === 1) {
      setIsDragOver(true);
    }
  }, []);

  const onDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragOver(false);
    }
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      dragCounter.current = 0;
      setIsDragOver(false);

      try {
        const storeState = useEditorStore.getState();
        const rawType = 
          event.dataTransfer.getData('application/reactflow') ||
          event.dataTransfer.getData('text/plain') ||
          storeState.draggedType;

        const type = rawType as ComponentType;
        if (!type || !COMPONENT_DEFINITIONS[type]) {
          return;
        }

        const position = screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });

        const def = COMPONENT_DEFINITIONS[type];
        const newNode = {
          id: `node_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          type: 'custom',
          position,
          data: {
            label: def.label,
            componentType: type,
            config: { ...def.defaultConfig },
            status: 'idle',
          },
        };

        addNode(newNode);
        storeState.setDraggedType(null);
      } catch (e: any) {
        console.error('Failed to drop node:', e);
      }
    },
    [addNode, screenToFlowPosition]
  );

  return (
    <div 
      className={cn(
        'w-full h-full flex-1 relative select-none transition-colors duration-200',
        isDragOver && 'bg-blue-950/20 ring-2 ring-inset ring-blue-500/50'
      )} 
      style={{ width: '100%', height: '100%' }}
      ref={reactFlowWrapper}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Visual Dropzone Indicator (Non-blocking: pointer-events-none) */}
      {isDragOver && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-4 py-2 rounded-full bg-blue-600/90 border border-blue-400/50 shadow-2xl flex items-center gap-2 text-white">
            <Sparkles size={14} className="animate-spin" />
            <span className="text-xs font-semibold tracking-wide">Drop anywhere on canvas to place component</span>
          </div>
        </div>
      )}

      {/* Non-blocking Empty Canvas Watermark (pointer-events-none so it never blocks drops or clicks) */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 p-6 text-center select-none">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center mb-3 shadow-inner">
            <Layers size={22} strokeWidth={1.5} />
          </div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">Architecture Canvas Ready</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1 max-w-sm leading-relaxed">
            Drag components from the library or click to place them on the grid.
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500 dark:text-zinc-500 font-mono">
            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300">
              1. Add Components
            </span>
            <ArrowRight size={10} className="text-slate-400 dark:text-zinc-600" />
            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300">
              2. Wire Connections
            </span>
            <ArrowRight size={10} className="text-slate-400 dark:text-zinc-600" />
            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300">
              3. Run Simulation
            </span>
          </div>
        </div>
      )}

      {/* Floating Canvas Guide Button */}
      <button
        onClick={() => setShowHelpModal(true)}
        className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-md bg-white/90 hover:bg-slate-100 border border-slate-200 text-slate-700 dark:bg-[#12151e]/90 dark:hover:bg-[#181d2a] dark:border-[#1e2330] dark:text-zinc-300 dark:hover:text-white text-[11px] flex items-center gap-1.5 backdrop-blur-sm transition-all shadow-sm"
        title="Show diagram instructions"
      >
        <HelpCircle size={13} className="text-slate-500 dark:text-zinc-400" />
        <span className="font-medium">Guide &amp; Tips</span>
      </button>

      {/* Fully Contained, Scrollable Help Modal */}
      {showHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How to Build Your Architecture"
          onClick={() => setShowHelpModal(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0f1629] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 dark:text-blue-400 flex items-center justify-center">
                  <Workflow size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">How to Build Your Architecture</h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Interactive Diagramming Guide</p>
                </div>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-2.5 overflow-y-auto custom-scrollbar flex-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-blue-500/20 text-blue-500 dark:text-blue-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  1
                </span>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs">Add Components</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Drag any component from the left sidebar or click to add it.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  2
                </span>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs flex items-center gap-1.5">
                    <Move size={11} className="text-emerald-500 dark:text-emerald-400" /> Move &amp; Position
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Click and drag any node card to reposition it on the canvas.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  3
                </span>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs">Connect Nodes</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Hover over handle dots on components, drag a connection line to any other node.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-purple-500/20 text-purple-600 dark:text-purple-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  4
                </span>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs flex items-center gap-1.5">
                    <Sliders size={11} className="text-purple-500 dark:text-purple-400" /> Tune Parameters
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Select a component to configure its throughput, latency, and replica counts.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  5
                </span>
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs flex items-center gap-1.5">
                    <Play size={11} className="text-rose-500 dark:text-rose-400" /> Run Simulation
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Click <strong>Simulate</strong> to inject traffic and view real-time latency and bottleneck reports.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => selectNode(node.id)}
        onEdgeClick={(_, edge) => selectEdge(edge.id)}
        onPaneClick={() => selectNode(null)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={{ type: 'traffic', animated: true }}
        className="w-full h-full bg-slate-50 dark:bg-[#090a0f]"
        style={{ width: '100%', height: '100%' }}
        connectionMode={ConnectionMode.Loose}
        connectionRadius={35}
        snapToGrid={true}
        snapGrid={[15, 15]}
        fitViewOptions={{ padding: 0.2 }}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.2}
        maxZoom={2.5}
        deleteKeyCode={['Backspace', 'Delete']}
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} className="!opacity-70 dark:!opacity-40" />
        <Controls className="!bg-white dark:!bg-[#12151e] !border-slate-200 dark:!border-[#1e2330] !rounded-lg overflow-hidden [&>button]:!border-b-slate-200 dark:[&>button]:!border-b-[#1e2330] [&>button]:!bg-white dark:[&>button]:!bg-[#12151e] [&>button]:!fill-slate-600 dark:[&>button]:!fill-zinc-400 hover:[&>button]:!bg-slate-100 dark:hover:[&>button]:!bg-zinc-800" />
        <MiniMap 
          className="!bg-white/90 dark:!bg-[#0c0e14]/90 !border !border-slate-200 dark:!border-[#1e2330] !rounded-lg overflow-hidden shadow-md" 
          nodeColor="#3b82f6"
          maskColor="rgba(100, 116, 139, 0.2)"
        />
      </ReactFlow>
    </div>
  );
}
