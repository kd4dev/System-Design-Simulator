import { create } from 'zustand';
import { 
  Node, 
  Edge, 
  NodeChange, 
  EdgeChange, 
  Connection, 
  applyNodeChanges, 
  applyEdgeChanges, 
  addEdge 
} from '@xyflow/react';
import { ComponentType } from '../types/editor';

export interface EditorSnapshot {
  nodes: Node[];
  edges: Edge[];
}

interface EditorState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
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
  deleteNode: (nodeId: string) => void;
  deleteEdge: (edgeId: string) => void;
  selectNode: (id: string | null) => void;
  setDraggedType: (type: ComponentType | null) => void;

  // Batch & State Synchronization
  setArchitecture: (nodes: Node[], edges: Edge[]) => void;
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
}

export const useEditorStore = create<EditorState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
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
      edges: addEdge({ ...connection, animated: true }, state.edges),
      isDirty: true,
    }));
  },

  addNode: (node) => {
    get().pushHistorySnapshot();
    set((state) => ({
      nodes: [...state.nodes, node],
      selectedNodeId: node.id,
      isDirty: true,
    }));
  },

  updateNodeConfig: (nodeId, configUpdates) => {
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
      isDirty: true,
    }));
  },

  selectNode: (id) => set({ selectedNodeId: id }),
  setDraggedType: (type) => set({ draggedType: type }),

  setArchitecture: (nodes, edges) => set({ nodes, edges, isDirty: true }),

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
        componentType: n.type || n.data?.componentType || 'server',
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
      animated: e.animated !== false,
    }));

    set({
      nodes: mappedNodes,
      edges: mappedEdges,
      isDirty: false,
      undoStack: [],
      redoStack: [],
    });
  },

  getSerializableArchitecture: () => {
    const { nodes, edges } = get();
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
        config: {},
      })),
      settings: {
        trafficPattern: { type: 'constant', rate: 1000 },
        duration: 60,
        timeStep: 0.1,
        seed: 42,
      },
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
}));

