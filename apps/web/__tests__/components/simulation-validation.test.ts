import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../../stores/editor-store';

describe('Simulation Pre-flight Architecture Validation', () => {
  beforeEach(() => {
    useEditorStore.setState({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      isDirty: false,
    });
  });

  it('detects empty architecture before running simulation', () => {
    const arch = useEditorStore.getState().getSerializableArchitecture();
    const isEmpty = !arch.nodes || arch.nodes.length === 0;
    expect(isEmpty).toBe(true);
  });

  it('passes pre-flight check when components are present on canvas', () => {
    useEditorStore.getState().addNode({
      id: 'client-1',
      type: 'custom',
      position: { x: 100, y: 100 },
      data: {
        label: 'Client',
        componentType: 'client',
        config: {},
        status: 'idle',
      },
    });

    useEditorStore.getState().addNode({
      id: 'server-1',
      type: 'custom',
      position: { x: 300, y: 100 },
      data: {
        label: 'App Server',
        componentType: 'server',
        config: {},
        status: 'idle',
      },
    });

    const arch = useEditorStore.getState().getSerializableArchitecture();
    expect(arch.nodes).toHaveLength(2);
    expect(arch.nodes.length > 0).toBe(true);
  });
});
