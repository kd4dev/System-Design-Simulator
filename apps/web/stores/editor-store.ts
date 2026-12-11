import { create } from 'zustand';
import {
  Node,
  Edge,
  NodeChange,
  EdgeChange,
  Connection,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  MarkerType,
} from '@xyflow/react';
import { ComponentType } from '../types/editor';

export interface EditorSnapshot {
  nodes: Node[];
  edges: Edge[];
}

export interface EdgeFlowMetric {
  rps: number;
  utilization: number;
}

interface EditorState {
  nodes: Node[];
  edges: Edge[];
  architectureSettings: Record<string, any>;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  draggedType: ComponentType | null;
  isDirty: boolean;
  isSaving: boolean;
  saveError: string | null;
  lastSaved: Date | null;
  undoStack: EditorSnapshot[];
  redoStack: EditorSnapshot[];

  // React Flow Handlers
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  // Node & Edge mutations
  addNode: (node: Node) => void;
  updateNodeConfig: (nodeId: string, configUpdates: Record<string, any>) => void;
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateEdgeConfig: (edgeId: string, configUpdates: Record<string, any>) => void;
  deleteNode: (nodeId: string) => void;
  deleteEdge: (edgeId: string) => void;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  setDraggedType: (type: ComponentType | null) => void;

  // Batch & State Synchronization
  setArchitecture: (nodes: Node[], edges: Edge[]) => void;
  setArchitectureSettings: (settings: Record<string, any>) => void;
  loadArchitecture: (arch: Record<string, any>) => void;
  getSerializableArchitecture: () => Record<string, any>;

  // Persistence flags
  setDirty: (isDirty?: boolean) => void;
  setIsSaving: (isSaving: boolean) => void;
  setSaveError: (error: string | null) => void;
  markSaved: () => void;

  // History
  pushHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;

  // Transient Simulation Visualization
  setSimulationStepMetrics: (
    nodeMetrics: Record<string, any>,
    edgeFlows?: Record<string, EdgeFlowMetric>
  ) => void;
  clearSimulationMetrics: () => void;
}

const DEFAULT_SETTINGS: Record<string, any> = {
  trafficPattern: { type: 'constant', rate: 1000 },
  duration: 60,
  timeStep: 0.1,
  seed: 42,
};

export const useEditorStore = create<EditorState>((set, get) => ({
  nodes: [],
  edges: [],
  architectureSettings: { ...DEFAULT_SETTINGS },
  selectedNodeId: null,
  selectedEdgeId: null,
  draggedType: null,
  isDirty: false,
  isSaving: false,
  saveError: null,
  lastSaved: null,
  undoStack: [],
  redoStack: [],

  onNodesChange: (changes) => {
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes),
      isDirty: true,
    }));
  },

  onEdgesChange: (changes) => {
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
      isDirty: true,
    }));
  },

  onConnect: (connection) => {
    get().pushHistorySnapshot();
    set((state) => ({
      edges: addEdge(
        {
          ...connection,
          type: 'traffic',
          animated: true,
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
          data: { config: {} },
        },
        state.edges
      ),
      isDirty: true,
    }));
  },

  addNode: (node) => {
    get().pushHistorySnapshot();
    set((state) => ({
      nodes: [...state.nodes, node],
      selectedNodeId: node.id,
      selectedEdgeId: null,
      isDirty: true,
    }));
  },

  updateNodeConfig: (nodeId, configUpdates) => {
    get().pushHistorySnapshot();
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id === nodeId) {
          const prevConfig = (n.data?.config as Record<string, any>) || {};
          return {
            ...n,
            data: {
              ...n.data,
              config: { ...prevConfig, ...configUpdates },
            },
          };
        }
        return n;
      }),
      isDirty: true,
    }));
  },

  updateNodeLabel: (nodeId, label) => {
    get().pushHistorySnapshot();
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id === nodeId) {
          return {
            ...n,
            data: { ...n.data, label },
          };
        }
        return n;
      }),
      isDirty: true,
    }));
  },

  updateEdgeConfig: (edgeId, configUpdates) => {
    get().pushHistorySnapshot();
    set((state) => ({
      edges: state.edges.map((e) => {
        if (e.id === edgeId) {
          const prevConfig = ((e.data as Record<string, any>)?.config as Record<string, any>) || {};
          return {
            ...e,
            data: {
              ...(e.data || {}),
              config: { ...prevConfig, ...configUpdates },
            },
          };
        }
        return e;
      }),
      isDirty: true,
    }));
  },

  deleteNode: (nodeId) => {
    get().pushHistorySnapshot();
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
      isDirty: true,
    }));
  },

  deleteEdge: (edgeId) => {
    get().pushHistorySnapshot();
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== edgeId),
      selectedEdgeId: state.selectedEdgeId === edgeId ? null : state.selectedEdgeId,
      isDirty: true,
    }));
  },

  selectNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
  selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),
  setDraggedType: (type) => set({ draggedType: type }),

  setArchitecture: (nodes, edges) => set({ nodes, edges, isDirty: true }),

  setArchitectureSettings: (settings) =>
    set((state) => ({
      architectureSettings: { ...state.architectureSettings, ...settings },
      isDirty: true,
    })),

  loadArchitecture: (arch) => {
    if (!arch) return;
    const rawNodes = Array.isArray(arch.nodes) ? arch.nodes : [];
    const rawEdges = Array.isArray(arch.edges) ? arch.edges : [];

    const mappedNodes: Node[] = rawNodes.map((n: any) => ({
      id: n.id,
      type: 'custom',
      position: n.position || { x: 100, y: 100 },
      data: {
        label: n.label || n.data?.label || n.id,
        componentType: n.type && n.type !== 'custom' && n.type !== 'architectureNode'
          ? n.type
          : n.data?.componentType || 'server',
        config: n.config || n.data?.config || {},
        status: n.data?.status || 'idle',
        metrics: n.data?.metrics,
      },
    }));

    const mappedEdges: Edge[] = rawEdges.map((e: any) => ({
      id: e.id || `e-${e.source}-${e.target}`,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle || null,
      targetHandle: e.targetHandle || null,
      type: 'traffic',
      animated: e.animated !== false,
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
      data: { config: e.config || e.data?.config || {} },
    }));

    set({
      nodes: mappedNodes,
      edges: mappedEdges,
      architectureSettings:
        arch.settings && Object.keys(arch.settings).length > 0
          ? { ...DEFAULT_SETTINGS, ...arch.settings }
          : { ...DEFAULT_SETTINGS },
      selectedNodeId: null,
      selectedEdgeId: null,
      isDirty: false,
      undoStack: [],
      redoStack: [],
    });
  },

  getSerializableArchitecture: () => {
    const { nodes, edges, architectureSettings } = get();
    return {
      schemaVersion: '1.0',
      nodes: nodes.map((n) => {
        const compType = (n.data?.componentType as string) || (n.type !== 'custom' ? n.type : 'server');
        return {
          id: n.id,
          type: compType,
          label: (n.data?.label as string) || n.id,
          position: {
            x: Math.round(n.position.x),
            y: Math.round(n.position.y),
          },
          config: (n.data?.config as Record<string, any>) || {},
          data: n.data || {},
        };
      }),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || null,
        targetHandle: e.targetHandle || null,
        config: ((e.data as Record<string, any>)?.config as Record<string, any>) || {},
      })),
      settings: architectureSettings || { ...DEFAULT_SETTINGS },
      metadata: {},
    };
  },

  setDirty: (isDirty = true) => set({ isDirty }),
  setIsSaving: (isSaving) => set({ isSaving }),
  setSaveError: (error) => set({ saveError: error }),
  markSaved: () => set({ isDirty: false, isSaving: false, saveError: null, lastSaved: new Date() }),

  pushHistorySnapshot: () => {
    const { nodes, edges, undoStack } = get();
    const snapshot: EditorSnapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
    };
    set({
      undoStack: [...undoStack.slice(-20), snapshot],
      redoStack: [],
    });
  },

  undo: () => {
    const { undoStack, redoStack, nodes, edges } = get();
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const current: EditorSnapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
    };

    set({
      nodes: previous.nodes,
      edges: previous.edges,
      undoStack: undoStack.slice(0, -1),
      redoStack: [current, ...redoStack],
      isDirty: true,
    });
  },

  redo: () => {
    const { undoStack, redoStack, nodes, edges } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    const current: EditorSnapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
    };

    set({
      nodes: next.nodes,
      edges: next.edges,
      redoStack: redoStack.slice(1),
      undoStack: [...undoStack, current],
      isDirty: true,
    });
  },

  setSimulationStepMetrics: (nodeMetrics, edgeFlows) => {
    set((state) => ({
      nodes: state.nodes.map((node) => {
        const m = nodeMetrics[node.id];
        if (!m) return node;

        const util = typeof m.utilization === 'number' ? m.utilization : 0;
        const err = typeof m.error_rate === 'number' ? m.error_rate : 0;
        const queue = typeof m.queue_depth === 'number' ? m.queue_depth : 0;

        let status = 'healthy';
        if (err > 0.05 || util > 0.95 || queue > 100) {
          status = 'critical';
        } else if (util > 0.85 || queue > 50) {
          status = 'hot';
        } else if (util > 0.7 || queue > 10) {
          status = 'warning';
        }

        return {
          ...node,
          data: {
            ...node.data,
            status,
            metrics: {
              throughput: m.throughput ?? 0,
              latency: m.latency ?? 0,
              utilization: util,
              queue_depth: queue,
              error_rate: err,
              dropped: m.dropped ?? 0,
            },
          },
        };
      }),
      edges: edgeFlows
        ? state.edges.map((edge) => {
            const flow = edgeFlows[edge.id];
            if (!flow) return edge;
            return {
              ...edge,
              data: {
                ...(edge.data || {}),
                liveFlow: flow,
              },
            };
          })
        : state.edges,
    }));
  },

  clearSimulationMetrics: () => {
    set((state) => ({
      nodes: state.nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          status: 'idle',
          metrics: undefined,
        },
      })),
      edges: state.edges.map((edge) => ({
        ...edge,
        data: {
          ...(edge.data || {}),
          liveFlow: undefined,
        },
      })),
    }));
  },
}));
