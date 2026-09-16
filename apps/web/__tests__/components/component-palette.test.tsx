import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentPalette } from '../../components/editor/component-palette';
import { useEditorStore } from '../../stores/editor-store';
import { ReactFlowProvider } from '@xyflow/react';

// Mock useReactFlow
vi.mock('@xyflow/react', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    useReactFlow: () => ({
      screenToFlowPosition: ({ x, y }: { x: number; y: number }) => ({ x, y }),
    }),
  };
});

describe('ComponentPalette Drag and Drop', () => {
  beforeEach(() => {
    useEditorStore.setState({
      nodes: [],
      edges: [],
      draggedType: null,
      selectedNodeId: null,
    });
  });

  it('renders draggable component items across categories', () => {
    render(
      <ReactFlowProvider>
        <ComponentPalette />
      </ReactFlowProvider>
    );

    const clientNode = screen.getAllByText('Client')[0];
    expect(clientNode).toBeDefined();

    const draggableDiv = clientNode.closest('[draggable="true"]');
    expect(draggableDiv).not.toBeNull();
  });

  it('populates dataTransfer and updates draggedType on dragStart', () => {
    render(
      <ReactFlowProvider>
        <ComponentPalette />
      </ReactFlowProvider>
    );

    const clientItem = screen.getAllByText('Client')[0].closest('[draggable="true"]')!;
    const setDataMock = vi.fn();

    const mockDataTransfer = {
      setData: setDataMock,
      effectAllowed: '',
      types: [] as string[],
    };

    fireEvent.dragStart(clientItem, {
      dataTransfer: mockDataTransfer,
    });

    expect(setDataMock).toHaveBeenCalledWith('application/reactflow', 'client');
    expect(setDataMock).toHaveBeenCalledWith('text/plain', 'client');
    expect(mockDataTransfer.effectAllowed).toBe('move');
    expect(useEditorStore.getState().draggedType).toBe('client');
  });

  it('adds a node via click fallback', () => {
    render(
      <ReactFlowProvider>
        <ComponentPalette />
      </ReactFlowProvider>
    );

    const clientItem = screen.getAllByText('Client')[0].closest('[draggable="true"]')!;
    fireEvent.click(clientItem);

    const nodes = useEditorStore.getState().nodes;
    expect(nodes.length).toBe(1);
    expect(nodes[0].data.componentType).toBe('client');
  });
});