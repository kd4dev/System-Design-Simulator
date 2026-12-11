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

  it('updates node metrics and status dynamically during simulation playback', () => {
    useEditorStore.getState().addNode({
      id: 'db-1',
      type: 'custom',
      position: { x: 500, y: 100 },
      data: {
        label: 'Database',
        componentType: 'postgresql',
        config: {},
        status: 'idle',
      },
    });

    // Step with high utilization and queue
    useEditorStore.getState().setSimulationStepMetrics({
      'db-1': {
        throughput: 4500,
        latency: 85.0,
        utilization: 0.96,
        queue_depth: 120,
        error_rate: 0.08,
      },
    });

    const updatedNode = useEditorStore.getState().nodes.find((n) => n.id === 'db-1');
    expect(updatedNode?.data?.status).toBe('critical');
    expect((updatedNode?.data?.metrics as any)?.throughput).toBe(4500);
    expect((updatedNode?.data?.metrics as any)?.utilization).toBe(0.96);

    // Clear simulation metrics
    useEditorStore.getState().clearSimulationMetrics();
    const clearedNode = useEditorStore.getState().nodes.find((n) => n.id === 'db-1');
    expect(clearedNode?.data?.status).toBe('idle');
    expect(clearedNode?.data?.metrics).toBeUndefined();
  });
});
