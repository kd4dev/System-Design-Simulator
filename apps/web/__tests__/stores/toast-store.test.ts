import { describe, it, expect, beforeEach } from 'vitest';
import { useToastStore, toast } from '../../stores/toast-store';

describe('ToastStore', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
  });

  it('adds and removes a toast correctly', () => {
    toast.success('Architecture saved successfully');
    const state = useToastStore.getState();
    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].message).toBe('Architecture saved successfully');
    expect(state.toasts[0].variant).toBe('success');

    const id = state.toasts[0].id;
    useToastStore.getState().removeToast(id);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('supports error, warning, and info variants', () => {
    toast.error('Simulation failed');
    toast.warning('High memory usage');
    toast.info('Autosave enabled');

    const state = useToastStore.getState();
    expect(state.toasts).toHaveLength(3);
    expect(state.toasts[0].variant).toBe('error');
    expect(state.toasts[1].variant).toBe('warning');
    expect(state.toasts[2].variant).toBe('info');
  });
});
