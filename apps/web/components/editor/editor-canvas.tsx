'use client';
import React, { useCallback, useRef, useState } from 'react';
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
import { ArchitectureNode } from './architecture-node';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import { ComponentType } from '../../types/editor';
import { Sparkles, HelpCircle, X, Workflow, Sliders, Play, Move, Layers, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

const nodeTypes = { custom: ArchitectureNode };

export function EditorCanvas() {
  const nodes = useEditorStore(useShallow((s) => s.nodes));
  const edges = useEditorStore(useShallow((s) => s.edges));
  const onNodesChange = useEditorStore((s) => s.onNodesChange);
  const onEdgesChange = useEditorStore((s) => s.onEdgesChange);
  const onConnect = useEditorStore((s) => s.onConnect);
  const selectNode = useEditorStore((s) => s.selectNode);
  const addNode = useEditorStore((s) => s.addNode);

  const [isDragOver, setIsDragOver] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const dragCounter = useRef(0);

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
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4 shadow-inner">
            <Layers size={28} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-bold text-slate-200">Architecture Canvas Ready</h3>
          <p className="text-xs text-slate-400 mt-1.5 max-w-sm leading-relaxed">
            Drag components from the left palette onto the canvas or click to add.
          </p>
          <div className="mt-4 flex items-center gap-3 text-[11px] text-slate-500 font-mono">
            <span className="px-2.5 py-1 rounded-md bg-slate-800/60 border border-slate-700/50 text-slate-300">
              1. Add Components
            </span>
            <ArrowRight size={12} className="text-slate-600" />
            <span className="px-2.5 py-1 rounded-md bg-slate-800/60 border border-slate-700/50 text-slate-300">
              2. Connect Handles
            </span>
            <ArrowRight size={12} className="text-slate-600" />
            <span className="px-2.5 py-1 rounded-md bg-slate-800/60 border border-slate-700/50 text-slate-300">
              3. Simulate
            </span>
          </div>
        </div>
      )}

      {/* Floating Canvas Guide Button */}
      <button
        onClick={() => setShowHelpModal(true)}
        className="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white text-xs flex items-center gap-1.5 backdrop-blur-sm transition-all shadow-lg"
        title="Show diagram instructions"
      >
        <HelpCircle size={14} className="text-blue-400" />
        <span className="font-medium">Guide & Tips</span>
      </button>

      {/* Fully Contained, Scrollable Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-[#0f1629] border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                  <Workflow size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">How to Build Your Architecture</h3>
                  <p className="text-[11px] text-slate-400">Interactive Diagramming Guide</p>
                </div>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-3.5 overflow-y-auto custom-scrollbar flex-1 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  1
                </span>
                <div>
                  <h4 className="font-semibold text-slate-200">Add Components</h4>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">
                    Drag any component from the left sidebar onto the canvas, or click any component to add it with automatic cascading offset.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  2
                </span>
                <div>
                  <h4 className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Move size={12} className="text-emerald-400" /> Move & Position
                  </h4>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">
                    Click and drag any node card to reposition it across the workspace grid.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  3
                </span>
                <div>
                  <h4 className="font-semibold text-slate-200">Connect Nodes</h4>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">
                    Hover over any blue handle dot (Top, Bottom, Left, or Right) on a component, click and drag a line to any handle on another component. It will magnetically snap and stick!
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  4
                </span>
                <div>
                  <h4 className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Sliders size={12} className="text-purple-400" /> Tune Specifications
                  </h4>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">
                    Click on any component to select it and edit capacity, latency, and replica counts in the right Inspector panel.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-rose-500/20 text-rose-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  5
                </span>
                <div>
                  <h4 className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Play size={12} className="text-rose-400" /> Run Simulation
                  </h4>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">
                    Click <strong>Simulate</strong> in the top toolbar to inject traffic and view real-time latency and bottleneck reports.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                Got it, let&apos;s build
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
        onPaneClick={() => selectNode(null)}
        nodeTypes={nodeTypes}
        className="w-full h-full"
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
        <Background variant={BackgroundVariant.Dots} gap={16} size={1.2} color="#334155" />
        <Controls className="bg-slate-900 border-slate-800 fill-slate-300 text-slate-300" />
        <MiniMap 
          className="bg-slate-950/80 border border-slate-800 rounded-lg overflow-hidden" 
          nodeColor="#3b82f6"
          maskColor="rgba(15, 23, 42, 0.7)"
        />
      </ReactFlow>
    </div>
  );
}
