'use client';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useEditorStore } from '../../stores/editor-store';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import { ComponentType } from '../../types/editor';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Trash2, RotateCcw, Settings2, X, PanelRightClose } from 'lucide-react';

interface ConfigPanelProps {
  onClose?: () => void;
}

export function ConfigPanel({ onClose }: ConfigPanelProps = {}) {
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const selectedNode = useEditorStore(
    useShallow((s) => s.selectedNodeId ? s.nodes.find((n) => n.id === s.selectedNodeId) ?? null : null)
  );
  const updateNodeConfig = useEditorStore((s) => s.updateNodeConfig);
  const updateNodeLabel = useEditorStore((s) => s.updateNodeLabel);
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const selectNode = useEditorStore((s) => s.selectNode);

  if (!selectedNodeId) {
    return (
      <aside className="w-80 border-l border-white/5 bg-[#0a0a0a] p-6 h-full hidden lg:flex flex-col items-center justify-center text-center select-none z-10 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-colors"
            title="Collapse Inspector"
          >
            <PanelRightClose size={15} />
          </button>
        )}
        <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-500 mb-4 shadow-inner">
          <Settings2 size={28} strokeWidth={1.5} />
        </div>
        <h3 className="text-sm font-bold text-slate-200">No Component Selected</h3>
        <p className="text-xs text-slate-500 mt-2 max-w-[220px] leading-relaxed">
          Click any node on the canvas to inspect and tune its simulation properties.
        </p>
      </aside>
    );
  }

  const node = selectedNode;
  if (!node) return null;

  const compType = (node.data?.componentType as ComponentType) || 'server';
  const def = COMPONENT_DEFINITIONS[compType];
  const config = (node.data?.config as Record<string, any>) || {};
  const label = (node.data?.label as string) || def?.label || 'Node';

  const handleResetDefaults = () => {
    if (def?.defaultConfig) {
      updateNodeConfig(selectedNodeId, { ...def.defaultConfig });
    }
  };

  return (
    <aside className="w-80 border-l border-white/5 bg-[#0a0a0a] flex flex-col h-full z-10 select-none shadow-[-10px_0_30px_rgba(0,0,0,0.5)]">
      {/* Header */}
      <div className="p-5 border-b border-white/5 bg-black/20 flex items-start justify-between backdrop-blur-sm">
        <div className="min-w-0 pr-4">
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 uppercase tracking-widest mb-2 border border-blue-500/20">
            {def?.category || 'Component'}
          </span>
          <h2 className="text-lg font-bold text-slate-100 truncate tracking-tight">
            {label}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Collapse Inspector"
            >
              <PanelRightClose size={15} />
            </button>
          )}
          <button
            onClick={() => selectNode(null)}
            className="p-1.5 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Deselect component"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Form Fields */}
      <div className="flex-1 overflow-y-auto p-5 space-y-8 custom-scrollbar">
        {/* Basic Label */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-slate-500" />
            Identity
          </label>
          <Input
            value={label}
            onChange={(e) => updateNodeLabel(selectedNodeId, e.target.value)}
            placeholder="Component name"
            className="text-sm h-10 bg-white/5 border-white/10 rounded-xl text-white focus:border-blue-500/50"
          />
        </div>

        {/* Dynamic Properties */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <div className="w-1 h-1 rounded-full bg-blue-500" />
              Parameters
            </label>
            <button
              onClick={handleResetDefaults}
              className="text-[10px] font-medium px-2 py-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 flex items-center gap-1.5 transition-colors"
              title="Reset to default config"
            >
              <RotateCcw size={10} /> Reset
            </button>
          </div>

          <div className="space-y-3">
            {Object.keys(config).length === 0 ? (
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 border-dashed text-center">
                <p className="text-xs text-slate-500">No tunable parameters available.</p>
              </div>
            ) : (
              Object.entries(config).map(([key, val]) => {
                const formattedLabel = key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, (str) => str.toUpperCase());
                const isNumber = typeof val === 'number';
                const isBool = typeof val === 'boolean';

                if (isBool) {
                  return (
                    <div key={key} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-sm font-medium text-slate-300">{formattedLabel}</span>
                      <input
                        type="checkbox"
                        checked={val}
                        onChange={(e) => updateNodeConfig(selectedNodeId, { [key]: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500/50 focus:ring-offset-slate-900"
                      />
                    </div>
                  );
                }

                return (
                  <div key={key} className="bg-white/5 p-3 rounded-xl border border-white/5 focus-within:border-white/20 transition-colors">
                    <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                      {formattedLabel}
                    </label>
                    <Input
                      type={isNumber ? 'number' : 'text'}
                      value={val ?? ''}
                      onChange={(e) =>
                        updateNodeConfig(selectedNodeId, {
                          [key]: isNumber ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value,
                        })
                      }
                      className="text-sm h-8 bg-transparent border-none px-0 focus:ring-0 text-white placeholder:text-slate-600"
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="p-5 border-t border-white/5 bg-black/20 backdrop-blur-sm">
        <Button
          variant="destructive"
          className="w-full h-10 gap-2 text-xs font-bold rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors"
          onClick={() => deleteNode(selectedNodeId)}
        >
          <Trash2 size={16} /> Delete Component
        </Button>
      </div>
    </aside>
  );
}
