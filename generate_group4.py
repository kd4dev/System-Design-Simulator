import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "components/editor/editor-canvas.tsx": """'use client';
import React, { useCallback, useRef } from 'react';
import { ReactFlow, MiniMap, Controls, Background, useNodesState, useEdgesState, addEdge, Connection, Edge, Node, BackgroundVariant, applyNodeChanges, applyEdgeChanges, NodeChange, EdgeChange } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEditorStore } from '../../stores/editor-store';
import { ArchitectureNode } from './architecture-node';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';

const nodeTypes = { custom: ArchitectureNode };

export function EditorCanvas({ initialNodes = [], initialEdges = [] }: { initialNodes?: Node[], initialEdges?: Edge[] }) {
  const [nodes, setNodes] = useNodesState(initialNodes);
  const [edges, setEdges] = useEdgesState(initialEdges);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { selectNode, setDirty, pushCommand } = useEditorStore();

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds));
    setDirty();
  }, [setNodes, setDirty]);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
    setDirty();
  }, [setEdges, setDirty]);

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge(params, eds));
    setDirty();
  }, [setEdges, setDirty]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow');
    if (!type || !COMPONENT_DEFINITIONS[type as any]) return;

    const bounds = reactFlowWrapper.current?.getBoundingClientRect();
    if (!bounds) return;

    const position = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    const def = COMPONENT_DEFINITIONS[type as any];
    const newNode = {
      id: `node_${Date.now()}`,
      type: 'custom',
      position,
      data: { label: def.label, componentType: type, config: { ...def.defaultConfig } }
    };
    
    setNodes((nds) => nds.concat(newNode));
    setDirty();
  }, [setNodes, setDirty]);

  return (
    <div className="w-full h-full flex-1" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeClick={(_, node) => selectNode(node.id)}
        onPaneClick={() => selectNode(null)}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
""",
    "components/editor/component-palette.tsx": """'use client';
import React from 'react';
import { getComponentsByCategory } from '../../features/architecture/component-registry';
import * as Icons from 'lucide-react';
import { cn } from '../../lib/utils';

export function ComponentPalette() {
  const categories = getComponentsByCategory();

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 h-full overflow-y-auto">
      <div className="text-lg font-semibold mb-4">Components</div>
      {Object.entries(categories).map(([category, items]) => (
        <div key={category} className="mb-6">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{category}</h3>
          <div className="grid gap-2">
            {items.map(item => {
              const Icon = (Icons as any)[item.icon] || Icons.Box;
              return (
                <div
                  key={item.type}
                  className="flex items-center gap-3 p-2 rounded border border-slate-200 dark:border-slate-800 cursor-grab hover:bg-slate-50 dark:hover:bg-slate-900"
                  draggable
                  onDragStart={(e) => onDragStart(e, item.type)}
                >
                  <Icon size={18} style={{ color: item.color }} />
                  <span className="text-sm">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </aside>
  );
}
""",
    "components/editor/architecture-node.tsx": """import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import * as Icons from 'lucide-react';
import { cn } from '../../lib/utils';

export function ArchitectureNode({ data, selected }: any) {
  const def = COMPONENT_DEFINITIONS[data.componentType as any];
  if (!def) return null;
  const Icon = (Icons as any)[def.icon] || Icons.Box;

  const statusColors = {
    healthy: 'border-healthy shadow-healthy/20',
    warning: 'border-warning shadow-warning/20',
    hot: 'border-hot shadow-hot/20',
    critical: 'border-critical shadow-critical/20',
    idle: 'border-slate-300 dark:border-slate-700',
  };

  const status = data.status || 'idle';

  return (
    <div className={cn(
      "px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border-2 min-w-[120px] shadow-md transition-all",
      statusColors[status as keyof typeof statusColors],
      selected && "ring-2 ring-primary ring-offset-2"
    )}>
      <Handle type="target" position={Position.Top} className="w-2 h-2" />
      <div className="flex items-center gap-2">
        <Icon size={16} style={{ color: def.color }} />
        <div className="text-sm font-medium">{data.label}</div>
      </div>
      {data.metrics && (
        <div className="mt-2 text-xs text-slate-500">
          <div>Lat: {data.metrics.latency}ms</div>
          <div>Req: {data.metrics.throughput}/s</div>
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className="w-2 h-2" />
    </div>
  );
}
""",
    "components/editor/config-panel.tsx": """'use client';
import React from 'react';
import { useEditorStore } from '../../stores/editor-store';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import { useReactFlow } from '@xyflow/react';
import { Input } from '../ui/input';

export function ConfigPanel() {
  const selectedNodeId = useEditorStore(s => s.selectedNodeId);
  const { getNode, setNodes } = useReactFlow();
  
  if (!selectedNodeId) return <div className="w-80 border-l border-slate-200 dark:border-slate-800 p-4 h-full hidden md:block"><div className="text-slate-500 text-sm">Select a node to configure</div></div>;
  
  const node = getNode(selectedNodeId);
  if (!node) return null;

  const def = COMPONENT_DEFINITIONS[node.data.componentType as any];

  const updateData = (key: string, value: any) => {
    setNodes(nds => nds.map(n => {
      if (n.id === selectedNodeId) {
        return { ...n, data: { ...n.data, [key]: value } };
      }
      return n;
    }));
  };

  const updateConfig = (key: string, value: any) => {
    setNodes(nds => nds.map(n => {
      if (n.id === selectedNodeId) {
        return { ...n, data: { ...n.data, config: { ...(n.data.config as any), [key]: value } } };
      }
      return n;
    }));
  };

  return (
    <aside className="w-80 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 h-full overflow-y-auto">
      <h2 className="font-semibold text-lg mb-4">Configuration</h2>
      <div className="space-y-4">
        <Input label="Label" value={node.data.label as string} onChange={e => updateData('label', e.target.value)} />
        <div className="text-sm font-medium text-slate-500 mb-2">Type: {def?.label}</div>
        
        {/* Placeholder for specific config forms based on component type */}
        <div className="space-y-2 mt-4">
          <h3 className="text-sm font-semibold">Properties</h3>
          {Object.entries(node.data.config as any || {}).map(([k, v]) => (
            <div key={k}>
              <label className="text-xs text-slate-500 capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</label>
              <Input value={v as string} onChange={e => updateConfig(k, e.target.type === 'number' ? Number(e.target.value) : e.target.value)} type={typeof v === 'number' ? 'number' : 'text'} />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 4 created.")
