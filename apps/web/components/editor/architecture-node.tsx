'use client';
import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Pencil } from 'lucide-react';
import { COMPONENT_DEFINITIONS, getComponentIcon } from '../../features/architecture/component-registry';
import { useEditorStore } from '../../stores/editor-store';
import { cn } from '../../lib/utils';
import { ComponentType } from '../../types/editor';

const statusStyles: Record<string, string> = {
  idle: 'border-slate-200 hover:border-slate-300 dark:border-white/[0.08] dark:hover:border-white/[0.18]',
  healthy: 'border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.06)]',
  warning: 'border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.06)]',
  hot: 'border-orange-500/50 shadow-[0_0_12px_rgba(249,115,22,0.08)]',
  critical: 'border-rose-500/60 shadow-[0_0_14px_rgba(239,68,68,0.12)]',
};

const categoryBadges: Record<string, string> = {
  traffic: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  compute: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20',
  storage: 'bg-purple-500/10 text-purple-600 dark:text-purple-300 border-purple-500/20',
  performance: 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20',
  other: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800/80 dark:text-zinc-400 dark:border-zinc-700/60',
};

export const ArchitectureNode = memo(function ArchitectureNode({ id, data, selected }: any) {
  const def = COMPONENT_DEFINITIONS[data.componentType as ComponentType];
  const selectNode = useEditorStore((s) => s.selectNode);

  if (!def) return null;
  const Icon = getComponentIcon(def.icon);
  const status = data.status || 'idle';

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectNode(id);
  };

  return (
    <div
      className={cn(
        'relative px-3.5 py-3 rounded-xl bg-white/95 dark:bg-[#11131a]/95 backdrop-blur-md border transition-all duration-150 shadow-md select-none group min-w-[155px] max-w-[225px]',
        statusStyles[status],
        selected && 'border-blue-500 ring-2 ring-blue-500/20 shadow-lg'
      )}
    >
      {/* Top Handle */}
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        isConnectableStart={true}
        isConnectableEnd={true}
        title="Input / Target handle"
        className="!w-3 !h-3 !border-2 !border-white dark:!border-[#11131a] !bg-sky-500 hover:!bg-sky-400 cursor-crosshair shadow-sm transition-transform hover:scale-125"
      />

      {/* Left Handle */}
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        isConnectableStart={true}
        isConnectableEnd={true}
        title="Input / Target handle"
        className="!w-3 !h-3 !border-2 !border-white dark:!border-[#11131a] !bg-sky-500 hover:!bg-sky-400 cursor-crosshair shadow-sm transition-transform hover:scale-125"
      />

      {/* Edit button */}
      <button
        onClick={handleEditClick}
        className="absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors z-20 opacity-70 group-hover:opacity-100"
        title="Edit configuration"
        aria-label="Edit component configuration"
      >
        <Pencil size={11} />
      </button>

      <div className="flex items-start gap-2.5 pointer-events-none pr-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 border border-slate-200 dark:bg-white/[0.04] dark:border-white/[0.06]"
          style={{ color: def.color }}
        >
          <Icon size={15} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-slate-900 dark:text-white truncate leading-tight">
            {data.label}
          </div>
          <span
            className={cn(
              'inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider border',
              categoryBadges[def.category] || categoryBadges.other
            )}
          >
            {def.label}
          </span>
        </div>
      </div>

      {data.metrics && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06] space-y-1 pointer-events-none">
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-blue-500 dark:text-blue-400 font-semibold">{Math.round(data.metrics.latency || 0)}ms</span>
            <span className="text-emerald-500 dark:text-emerald-400 font-semibold">{Math.round(data.metrics.throughput || 0)}/s</span>
            {data.metrics.utilization !== undefined && (
              <span
                className={cn(
                  'px-1 py-0.2 rounded font-semibold',
                  data.metrics.utilization > 0.85
                    ? 'text-rose-500 dark:text-rose-400 bg-rose-500/10'
                    : data.metrics.utilization > 0.7
                    ? 'text-amber-500 dark:text-amber-400 bg-amber-500/10'
                    : 'text-slate-500 dark:text-zinc-400'
                )}
              >
                {Math.round(data.metrics.utilization * 100)}%
              </span>
            )}
          </div>
          {(data.metrics.queue_depth > 1 || data.metrics.error_rate > 0.005) && (
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 dark:text-zinc-400">
              <span>Q: {Math.round(data.metrics.queue_depth || 0)}</span>
              {data.metrics.error_rate > 0.005 && (
                <span className="text-rose-500 dark:text-rose-400 font-semibold">
                  Err: {(data.metrics.error_rate * 100).toFixed(1)}%
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Right Handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        isConnectableStart={true}
        isConnectableEnd={true}
        title="Output / Source handle"
        className="!w-3 !h-3 !border-2 !border-white dark:!border-[#11131a] !bg-emerald-500 hover:!bg-emerald-400 cursor-crosshair shadow-sm transition-transform hover:scale-125"
      />

      {/* Bottom Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        isConnectableStart={true}
        isConnectableEnd={true}
        title="Output / Source handle"
        className="!w-3 !h-3 !border-2 !border-white dark:!border-[#11131a] !bg-emerald-500 hover:!bg-emerald-400 cursor-crosshair shadow-sm transition-transform hover:scale-125"
      />
    </div>
  );
});
