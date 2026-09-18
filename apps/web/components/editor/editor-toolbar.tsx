'use client';
import React, { useState, useRef } from 'react';
import { 
  Play, 
  Save, 
  Undo, 
  Redo, 
  DollarSign, 
  CheckCircle2, 
  Download, 
  Upload,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { useEditorStore } from '../../stores/editor-store';
import { Button } from '../ui/button';
import { CostModal } from '../cost/cost-modal';
import { ValidationModal } from './validation-modal';
import { importExportApi } from '../../lib/api-services';
import { toast } from '../../stores/toast-store';
import Link from 'next/link';

interface EditorToolbarProps {
  projectName?: string;
  projectId: string;
  onSimulate: () => void;
  onSaveManual: () => void;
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
        // Fallback to client-side export
        const arch = useEditorStore.getState().getSerializableArchitecture();
        if (format === 'json') {
          content = JSON.stringify(arch, null, 2);
        } else {
          content = JSON.stringify(arch, null, 2); // Fallback JSON
        }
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
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-[#050505] shadow-sm z-20 select-none">
        {/* Left Side: Back button, Left Panel Toggle, Project Title, and Undo/Redo */}
        <div className="flex items-center gap-3">
          <Link
            href="/projects"
            className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Back to Projects"
          >
            <ArrowLeft size={16} />
          </Link>

          {onToggleLeft && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleLeft}
              className={`h-8 px-2 rounded-lg text-xs gap-1.5 transition-colors ${
                isLeftOpen
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
              title={isLeftOpen ? 'Collapse Component Palette' : 'Expand Component Palette'}
            >
              {isLeftOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
              <span className="hidden sm:inline font-medium text-[11px]">Components</span>
            </Button>
          )}

          <div className="h-4 w-[1px] bg-white/10" />

          <div className="flex flex-col justify-center">
            <h1 className="font-bold text-sm text-slate-100 max-w-[250px] truncate">
              {projectName || 'System Architecture'}
            </h1>
            <div className="text-[10px] flex items-center gap-1.5 mt-0.5">
              {isSaving ? (
                <span className="text-blue-400 flex items-center gap-1.5 font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                  </span>
                  Saving...
                </span>
              ) : saveError ? (
                <span className="text-red-400 flex items-center gap-1 font-medium">
                  <AlertCircle size={10} /> Save failed
                </span>
              ) : isDirty ? (
                <span className="text-amber-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Unsaved changes
                </span>
              ) : (
                <span className="text-slate-500 flex items-center gap-1 font-medium">
                  <CheckCircle2 size={10} className="text-emerald-500" /> Saved
                </span>
              )}
            </div>
          </div>

          <div className="h-4 w-[1px] bg-white/10 ml-2" />

          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
            <Button
              variant="ghost"
              size="sm"
              onClick={undo}
              disabled={!canUndo}
              className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
              title="Undo (Cmd+Z)"
            >
              <Undo size={14} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={redo}
              disabled={!canRedo}
              className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
              title="Redo (Cmd+Shift+Z)"
            >
              <Redo size={14} />
            </Button>
            <div className="w-[1px] h-4 bg-white/10 mx-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={onSaveManual}
              disabled={!isDirty || isSaving}
              className="h-7 px-2.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/10 gap-1.5 disabled:opacity-30 disabled:hover:bg-transparent font-medium"
              title="Save Now (Cmd+S)"
            >
              <Save size={14} /> Save
            </Button>
          </div>
        </div>

        {/* Right Side: Tools & Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl mr-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowValidationModal(true)}
              className="h-7 gap-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-medium"
            >
              <ShieldCheck size={14} className="text-emerald-400" /> Validate
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCostModal(true)}
              className="h-7 gap-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-medium"
            >
              <DollarSign size={14} className="text-blue-400" /> Cost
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
              className="h-7 gap-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-medium"
              title="Import Architecture (JSON or YAML)"
            >
              <Upload size={14} /> Import
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('json')}
              disabled={isExporting}
              className="h-7 gap-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-medium"
              title="Export Architecture JSON"
            >
              <Download size={14} /> Export
            </Button>

            {onToggleRight && (
              <>
                <div className="w-[1px] h-4 bg-white/10 mx-0.5" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onToggleRight}
                  className={`h-7 px-2 rounded-lg text-xs gap-1.5 transition-colors ${
                    isRightOpen
                      ? 'bg-purple-600/15 text-purple-300 border border-purple-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={isRightOpen ? 'Collapse Properties Inspector' : 'Expand Properties Inspector'}
                >
                  {isRightOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
                  <span className="hidden sm:inline font-medium text-[11px]">Inspector</span>
                </Button>
              </>
            )}
          </div>

          <Button
            size="sm"
            onClick={onSimulate}
            className="h-9 rounded-xl px-4 gap-2 text-xs bg-white hover:bg-slate-200 text-black font-bold shadow-[0_0_15px_rgba(255,255,255,0.15)] transition-all duration-300"
          >
            <Play size={14} fill="currentColor" /> Run Simulation
          </Button>
        </div>
      </header>

      {/* Modals */}
      {showCostModal && <CostModal onClose={() => setShowCostModal(false)} />}
      {showValidationModal && (
        <ValidationModal 
          projectId={projectId} 
          onClose={() => setShowValidationModal(false)} 
          onProceedToSimulate={onSimulate}
        />
      )}
    </>
  );
}
