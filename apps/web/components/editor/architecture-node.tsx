'use client';
import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { COMPONENT_DEFINITIONS, getComponentIcon } from '../../features/architecture/component-registry';
import { cn } from '../../lib/utils';
import { ComponentType } from '../../types/editor';

const statusStyles: Record<string, string> = {
  idle: 'border-slate-700/80 hover:border-slate-600',
  healthy: 'border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.08)]',
  warning: 'border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.08)]',
  hot: 'border-orange-500/40 shadow-[0_0_12px_rgba(249,115,22,0.08)]',
  critical: 'border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.12)]',
};

const categoryColors: Record<string, string> = {
  traffic: 'bg-blue-500/15 text-blue-400',
  compute: 'bg-emerald-500/15 text-emerald-400',
  storage: 'bg-violet-500/15 text-violet-400',
  performance: 'bg-rose-500/15 text-rose-400',
  other: 'bg-amber-500/15 text-amber-400',
};

export const ArchitectureNode = memo(function ArchitectureNode({ data, selected }: any) {
  const def = COMPONENT_DEFINITIONS[data.componentType as ComponentType];
  if (!def) return null;
  const Icon = getComponentIcon(def.icon);
  const status = data.status || 'idle';

  return (
    <div className={cn(
      'relative px-4 py-3 rounded-xl bg-[#0f1629] border-2 min-w-[140px] max-w-[200px] transition-colors duration-150 shadow-lg select-none',
      statusStyles[status],
      selected && 'border-blue-500/70 shadow-[0_0_20px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/30'
    )}>
      {/* Top Handle */}
      <Handle 
        type="target" 
        position={Position.Top} 
        id="top"
        isConnectableStart={true}
        isConnectableEnd={true}
        className="!w-3.5 !h-3.5 !border-2 !border-[#0f1629] !bg-blue-500 hover:!bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] cursor-crosshair" 
      />
      
      {/* Left Handle */}
      <Handle 
        type="target" 
        position={Position.Left} 
        id="left"
        isConnectableStart={true}
        isConnectableEnd={true}
        className="!w-3.5 !h-3.5 !border-2 !border-[#0f1629] !bg-blue-500 hover:!bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] cursor-crosshair" 
      />

      <div className="flex items-start gap-2.5 pointer-events-none">
        <div 
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-800/80"
          style={{ color: def.color }}
        >
          <Icon size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-slate-100 truncate leading-tight">
            {data.label}
          </div>
          <span className={cn(
            'inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider',
            categoryColors[def.category] || categoryColors.other
          )}>
            {def.category}
          </span>
        </div>
      </div>

      {data.metrics && (
        <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center gap-3 text-[10px] font-mono pointer-events-none">
          <span className="text-blue-400">{data.metrics.latency}ms</span>
          <span className="text-emerald-400">{data.metrics.throughput}/s</span>
        </div>
      )}

      {/* Right Handle */}
      <Handle 
        type="source" 
        position={Position.Right} 
        id="right"
        isConnectableStart={true}
        isConnectableEnd={true}
        className="!w-3.5 !h-3.5 !border-2 !border-[#0f1629] !bg-blue-500 hover:!bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] cursor-crosshair" 
      />

      {/* Bottom Handle */}
      <Handle 
        type="source" 
        position={Position.Bottom} 
        id="bottom"
        isConnectableStart={true}
        isConnectableEnd={true}
        className="!w-3.5 !h-3.5 !border-2 !border-[#0f1629] !bg-blue-500 hover:!bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] cursor-crosshair" 
      />
    </div>
  );
});
