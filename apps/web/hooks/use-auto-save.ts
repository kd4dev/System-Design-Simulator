import { useEffect, useRef, useCallback } from 'react';
import { projectsApi } from '../lib/api-services';
import { useEditorStore } from '../stores/editor-store';

export function useAutoSave(projectId: string, delay: number = 2000) {
  const isDirty = useEditorStore((s) => s.isDirty);
  const isSaving = useEditorStore((s) => s.isSaving);
  const saveError = useEditorStore((s) => s.saveError);
  const lastSaved = useEditorStore((s) => s.lastSaved);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveNow = useCallback(async () => {
    if (!projectId) return;
    const store = useEditorStore.getState();
    store.setIsSaving(true);
    store.setSaveError(null);

    try {
      const architecture = store.getSerializableArchitecture();
      await projectsApi.update(projectId, { architecture });
      store.markSaved();
    } catch (e: any) {
      store.setSaveError(e.message || 'Failed to save project');
      store.setIsSaving(false);
    }
  }, [projectId]);

  // Debounced autosave
  useEffect(() => {
    if (!isDirty || !projectId) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      saveNow();
    }, delay);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isDirty, projectId, delay, saveNow]);

  // Warn on beforeunload if dirty
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (useEditorStore.getState().isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  return { isSaving, saveError, lastSaved, saveNow };
}

