'use client';
import React, { useState, useRef } from 'react';
import yaml from 'js-yaml';
import {
  Play,
  Save,
  Undo,
  Redo,
  DollarSign,
  Download,
  Upload,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  History,
  FileCode2,
} from 'lucide-react';
import { useEditorStore } from '../../stores/editor-store';
import { Button } from '../ui/button';
import { CostModal } from '../cost/cost-modal';
import { ValidationModal } from './validation-modal';
import { SimulationHistoryModal } from './simulation-history-modal';
import { importExportApi } from '../../lib/api-services';
import { SimulationResult } from '../../types/api';
import { toast } from '../../stores/toast-store';
import Link from 'next/link';

interface EditorToolbarProps {
  projectName?: string;
  projectId: string;
  onSimulate: () => void;
  onSaveManual: () => void;
  onLoadHistoricalResult?: (result: SimulationResult) => void;
  isLeftOpen?: boolean;
  onToggleLeft?: () => void;
  isRightOpen?: boolean;
  onToggleRight?: () => void;
}

export function EditorToolbar({
  projectName,
  projectId,
  onSimulate,
  onSaveManual,
  onLoadHistoricalResult,
  isLeftOpen,
  onToggleLeft,
  isRightOpen,
  onToggleRight,
}: EditorToolbarProps) {
  const isDirty = useEditorStore((s) => s.isDirty);
  const isSaving = useEditorStore((s) => s.isSaving);
  const saveError = useEditorStore((s) => s.saveError);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.undoStack.length > 0);
  const canRedo = useEditorStore((s) => s.redoStack.length > 0);

  const [showCostModal, setShowCostModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async (format: 'json' | 'yaml' = 'json') => {
    setIsExporting(true);
    try {
      let content = '';
      let filename = `${(projectName || 'architecture').toLowerCase().replace(/\s+/g, '_')}.${format}`;

      try {
        const res = await importExportApi.exportArch(projectId, format);
        content = res.data;
        if (res.filename) filename = res.filename;
      } catch {
        const arch = useEditorStore.getState().getSerializableArchitecture();
        content = format === 'yaml' ? yaml.dump(arch) : JSON.stringify(arch, null, 2);
      }

      const mimeType = format === 'json' ? 'application/json' : 'text/yaml';
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Architecture exported as ${format.toUpperCase()}`);
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const format = file.name.endsWith('.yaml') || file.name.endsWith('.yml') ? 'yaml' : 'json';

      const res = await importExportApi.importArch(text, format);
      if (res.architecture) {
        useEditorStore.getState().loadArchitecture(res.architecture);
        useEditorStore.getState().setDirty(true);
        toast.success(`Imported ${file.name} successfully`);
      } else {
        throw new Error('Invalid architecture schema in file');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to import architecture');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <>
      <header className="h-12 border-b border-slate-200 dark:border-[#1e2330] flex items-center justify-between px-3 bg-white dark:bg-[#0c0e14] z-20 select-none transition-colors">
        <div className="flex items-center gap-2.5">
          <Link
            href="/projects"
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/60 transition-colors"
            title="Back to Projects"
          >
            <ArrowLeft size={15} />
          </Link>

          {onToggleLeft && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleLeft}
              className={`h-7 px-2 rounded-lg text-xs gap-1.5 transition-colors ${
                isLeftOpen
                  ? 'bg-slate-100 text-slate-900 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/40'
              }`}
              title={isLeftOpen ? 'Collapse Component Palette' : 'Expand Component Palette'}
            >
              {isLeftOpen ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider">Palette</span>
            </Button>
          )}

          <div className="h-3.5 w-[1px] bg-slate-200 dark:bg-[#1e2330]" />

          <div className="flex items-center gap-2">
            <h1 className="font-semibold text-xs text-slate-900 dark:text-zinc-100 max-w-[200px] truncate">
              {projectName || 'System Architecture'}
            </h1>

            <div className="text-[10px] flex items-center gap-1 font-mono">
              {isSaving ? (
                <span className="text-blue-500 dark:text-blue-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400 animate-pulse" /> Saving...
                </span>
              ) : saveError ? (
                <span className="text-red-500 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle size={10} /> Error
                </span>
              ) : isDirty ? (
                <span className="text-amber-500 dark:text-amber-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400" /> Unsaved
                </span>
              ) : (
                <span className="text-slate-500 dark:text-zinc-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Saved
                </span>
              )}
            </div>
          </div>

          <div className="h-3.5 w-[1px] bg-slate-200 dark:bg-[#1e2330] ml-1" />

          <div className="flex items-center gap-0.5 bg-slate-50 dark:bg-[#12151e] border border-slate-200 dark:border-[#1e2330] p-0.5 rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={undo}
              disabled={!canUndo}
              className="h-6 w-6 p-0 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-25"
              title="Undo (Cmd+Z)"
            >
              <Undo size={12} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={redo}
              disabled={!canRedo}
              className="h-6 w-6 p-0 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-25"
              title="Redo (Cmd+Shift+Z)"
            >
              <Redo size={12} />
            </Button>
            <div className="w-[1px] h-3 bg-slate-200 dark:bg-[#1e2330] mx-0.5" />
            <Button
              variant="ghost"
              size="sm"
              onClick={onSaveManual}
              disabled={!isDirty || isSaving}
              className="h-6 px-2 rounded-md text-[11px] text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 gap-1 disabled:opacity-25 font-medium"
              title="Save Now (Cmd+S)"
            >
              <Save size={12} /> Save
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-50 dark:bg-[#12151e] border border-slate-200 dark:border-[#1e2330] p-0.5 rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowValidationModal(true)}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
            >
              <ShieldCheck size={12} className="text-emerald-500 dark:text-emerald-400" /> Validate
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCostModal(true)}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
            >
              <DollarSign size={12} className="text-blue-500 dark:text-blue-400" /> Cost
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistoryModal(true)}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
              title="Simulation History & Run Comparison"
            >
              <History size={12} className="text-purple-500 dark:text-purple-400" /> History
            </Button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json,.yaml,.yml"
              className="hidden"
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
              title="Import Architecture (JSON or YAML)"
            >
              <Upload size={12} /> Import
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('json')}
              disabled={isExporting}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
              title="Export Architecture JSON"
            >
              <Download size={12} /> JSON
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('yaml')}
              disabled={isExporting}
              className="h-6 px-2 gap-1 text-[11px] text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 rounded-md font-medium"
              title="Export Architecture YAML"
            >
              <FileCode2 size={12} /> YAML
            </Button>

            {onToggleRight && (
              <>
                <div className="w-[1px] h-3 bg-slate-200 dark:bg-[#1e2330] mx-0.5" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onToggleRight}
                  className={`h-6 px-2 rounded-md text-[11px] gap-1 transition-colors ${
                    isRightOpen
                      ? 'bg-slate-100 text-slate-900 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700/60'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/40'
                  }`}
                  title={isRightOpen ? 'Collapse Inspector' : 'Expand Inspector'}
                >
                  {isRightOpen ? <PanelRightClose size={12} /> : <PanelRightOpen size={12} />}
                  <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider">Inspector</span>
                </Button>
              </>
            )}
          </div>

          <Button
            size="sm"
            onClick={onSimulate}
            className="h-7 rounded-lg px-3 gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-black font-semibold transition-all duration-150 shadow-sm"
          >
            <Play size={11} fill="currentColor" /> Run Simulation
          </Button>
        </div>
      </header>

      {showCostModal && <CostModal onClose={() => setShowCostModal(false)} />}
      {showValidationModal && (
        <ValidationModal
          projectId={projectId}
          onClose={() => setShowValidationModal(false)}
          onProceedToSimulate={onSimulate}
        />
      )}
      {showHistoryModal && (
        <SimulationHistoryModal
          projectId={projectId}
          onClose={() => setShowHistoryModal(false)}
          onLoadRun={(res) => onLoadHistoricalResult?.(res)}
        />
      )}
    </>
  );
}
