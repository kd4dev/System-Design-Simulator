'use client';
import React, { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
} from '@xyflow/react';
import { cn } from '../../lib/utils';

export const TrafficEdge = memo(function TrafficEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const liveFlow = (data as any)?.liveFlow as { rps?: number; utilization?: number } | undefined;
  const config = (data as any)?.config as { trafficPercentage?: number; weight?: number } | undefined;
  const splitPct = config?.trafficPercentage ?? config?.weight;

  const util = liveFlow?.utilization ?? 0;
  const rps = liveFlow?.rps;

  let strokeColor = selected ? '#3b82f6' : '#64748b';
  let strokeWidth = selected ? 2.5 : 1.75;
  let badgeClass = 'bg-white/95 dark:bg-[#11131a]/95 border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-300';

  if (liveFlow && typeof rps === 'number') {
    strokeWidth = rps > 0 ? 2.4 : 1.5;
    if (util > 0.95) {
      strokeColor = '#ef4444';
      badgeClass = 'bg-rose-500/95 border-rose-400 text-white';
    } else if (util > 0.85) {
      strokeColor = '#f97316';
      badgeClass = 'bg-orange-500/95 border-orange-400 text-white';
    } else if (util > 0.7) {
      strokeColor = '#f59e0b';
      badgeClass = 'bg-amber-500/95 border-amber-400 text-slate-950';
    } else if (rps > 0) {
      strokeColor = '#10b981';
      badgeClass = 'bg-emerald-500/95 border-emerald-400 text-white';
    }
  }

  const formatRps = (val: number) => {
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k/s`;
    return `${Math.round(val)}/s`;
  };

  const showLabel = (typeof rps === 'number' && rps > 0) || typeof splitPct === 'number';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: strokeColor,
          strokeWidth,
          transition: 'stroke 150ms ease, stroke-width 150ms ease',
        }}
      />
      {showLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              'px-1.5 py-0.5 rounded-md border text-[9px] font-mono font-semibold shadow-sm backdrop-blur-sm select-none transition-colors',
              badgeClass
            )}
          >
            {typeof rps === 'number' && rps > 0 ? formatRps(rps) : ''}
            {typeof rps === 'number' && rps > 0 && typeof splitPct === 'number' ? ' • ' : ''}
            {typeof splitPct === 'number' ? `${splitPct}%` : ''}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
