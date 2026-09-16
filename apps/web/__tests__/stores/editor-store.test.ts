import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../../stores/editor-store';
import { Node } from '@xyflow/react';

describe('EditorStore', () => {
  beforeEach(() => {
    // Reset store before each test
    useEditorStore.setState({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      isDirty: false,
      undoStack: [],
      redoStack: [],
    });
  });

  it('adds a node and sets dirty flag', () => {
    const newNode: Node = {
      id: 'node-1',
      type: 'custom',
      position: { x: 100, y: 150 },
      data: {
        label: 'API Gateway',
        componentType: 'api-gateway',
        config: { rateLimitPerSecond: 10000 },
      },
    };

    useEditorStore.getState().addNode(newNode);

    const state = useEditorStore.getState();
    expect(state.nodes).toHaveLength(1);
    expect(state.nodes[0].id).toBe('node-1');
    expect(state.selectedNodeId).toBe('node-1');
    expect(state.isDirty).toBe(true);
  });

  it('updates node configuration and label', () => {
    const initialNode: Node = {
      id: 'srv-1',
      type: 'custom',
      position: { x: 50, y: 50 },
      data: {
        label: 'Auth Service',
        componentType: 'microservice',
        config: { instances: 2, memory: 2048 },
      },
    };

    useEditorStore.getState().addNode(initialNode);
    useEditorStore.getState().updateNodeConfig('srv-1', { instances: 5, cpu: 4 });
    useEditorStore.getState().updateNodeLabel('srv-1', 'Auth Service v2');

    const updatedNode = useEditorStore.getState().nodes.find(n => n.id === 'srv-1');
    expect(updatedNode).toBeDefined();
    expect(updatedNode?.data.label).toBe('Auth Service v2');
    expect((updatedNode?.data.config as any).instances).toBe(5);
    expect((updatedNode?.data.config as any).memory).toBe(2048);
    expect((updatedNode?.data.config as any).cpu).toBe(4);
  });

  it('deletes a node and cascades to connected edges', () => {
    const nodeA: Node = { id: 'a', type: 'custom', position: { x: 0, y: 0 }, data: { label: 'A', componentType: 'client' } };
    const nodeB: Node = { id: 'b', type: 'custom', position: { x: 100, y: 0 }, data: { label: 'B', componentType: 'server' } };

    useEditorStore.getState().addNode(nodeA);
    useEditorStore.getState().addNode(nodeB);
    useEditorStore.getState().onConnect({ source: 'a', target: 'b', sourceHandle: null, targetHandle: null });

    expect(useEditorStore.getState().nodes).toHaveLength(2);
    expect(useEditorStore.getState().edges).toHaveLength(1);

    useEditorStore.getState().deleteNode('a');

    expect(useEditorStore.getState().nodes).toHaveLength(1);
    expect(useEditorStore.getState().nodes[0].id).toBe('b');
    expect(useEditorStore.getState().edges).toHaveLength(0); // connected edge removed
  });

  it('serializes and deserializes architecture for backend parity', () => {
    const rawArch = {
      schemaVersion: '1.0',
      nodes: [
        {
          id: 'lb-1',
          type: 'load-balancer',
          label: 'Primary LB',
          position: { x: 200, y: 100 },
          config: { algorithm: 'round-robin', maxConnections: 50000 },
        },
      ],
      edges: [],
    };

    useEditorStore.getState().loadArchitecture(rawArch);

    const loadedNodes = useEditorStore.getState().nodes;
    expect(loadedNodes).toHaveLength(1);
    expect(loadedNodes[0].type).toBe('custom'); // React Flow internal type
    expect(loadedNodes[0].data.componentType).toBe('load-balancer'); // Domain component type
    expect(useEditorStore.getState().isDirty).toBe(false);

    const serialized = useEditorStore.getState().getSerializableArchitecture();
    expect(serialized.schemaVersion).toBe('1.0');
    expect(serialized.nodes[0].type).toBe('load-balancer'); // Serialized back to backend type
    expect(serialized.nodes[0].label).toBe('Primary LB');
    expect(serialized.nodes[0].config.algorithm).toBe('round-robin');
  });

  it('supports undo and redo snapshots', () => {
    const node1: Node = { id: 'n1', type: 'custom', position: { x: 0, y: 0 }, data: { label: 'N1', componentType: 'client' } };
    const node2: Node = { id: 'n2', type: 'custom', position: { x: 10, y: 10 }, data: { label: 'N2', componentType: 'server' } };

    useEditorStore.getState().addNode(node1);
    useEditorStore.getState().addNode(node2);
    expect(useEditorStore.getState().nodes).toHaveLength(2);

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().nodes).toHaveLength(1);
    expect(useEditorStore.getState().nodes[0].id).toBe('n1');

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().nodes).toHaveLength(2);
  });
});