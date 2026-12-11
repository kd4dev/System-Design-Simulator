'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  BarChart3,
  AlertTriangle,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Activity,
  Clock,
  Zap,
  Server,
  Info,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  FastForward,
  Timer,
  CheckCircle2,
  Flame,
  LineChart as LineChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { cn } from '../../lib/utils';
import { useEditorStore } from '../../stores/editor-store';
import { Button } from '../ui/button';

interface SimulationResultsPanelProps {
  results: any;
  cost: any;
  onClose: () => void;
}

const CHART_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

export function SimulationResultsPanel({ results, cost, onClose }: SimulationResultsPanelProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'charts' | 'bottlenecks' | 'nodes' | 'cost'>('metrics');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const editorNodes = useEditorStore((s) => s.nodes);
  const nodeLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const n of editorNodes) {
      map[n.id] = String(n.data?.label || n.id);
    }
    return map;
  }, [editorNodes]);

  const timeSeries = useMemo(() => {
    return Array.isArray(results?.time_series) ? results.time_series : [];
  }, [results?.time_series]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(2);
  const [hasCompleted, setHasCompleted] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const setSimulationStepMetrics = useEditorStore((s) => s.setSimulationStepMetrics);
  const clearSimulationMetrics = useEditorStore((s) => s.clearSimulationMetrics);

  useEffect(() => {
    if (timeSeries.length > 0) {
      setCurrentIndex(0);
      setIsPlaying(true);
      setHasCompleted(false);
    }
  }, [timeSeries]);

  useEffect(() => {
    return () => {
      clearSimulationMetrics();
    };
  }, [clearSimulationMetrics]);

  useEffect(() => {
    if (timeSeries.length > 0 && currentIndex < timeSeries.length) {
      const snap = timeSeries[currentIndex];
      if (snap && snap.nodes) {
        setSimulationStepMetrics(snap.nodes, snap.edges);
      }
    }
  }, [currentIndex, timeSeries, setSimulationStepMetrics]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (isPlaying && timeSeries.length > 0) {
      const intervalMs = Math.max(25, Math.round(200 / playbackSpeed));

      timerRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev >= timeSeries.length - 1) {
            setIsPlaying(false);
            setHasCompleted(true);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, timeSeries.length, playbackSpeed]);

  const summary = results?.summary_metrics || {};
  const bottlenecks = results?.bottlenecks || [];
  const nodeMetrics = results?.node_metrics || {};
  const costItems = cost?.line_items || [];
  const bottleneckLookup = new Set(bottlenecks.map((b: any) => b.node_id));

  const currentSnapshot = timeSeries[currentIndex] || null;
  const currentTimestamp = currentSnapshot ? (currentSnapshot.timestamp ?? currentIndex) : 0;
  const totalDuration = timeSeries.length > 0
    ? (timeSeries[timeSeries.length - 1].timestamp ?? (timeSeries.length - 1))
    : (summary.total_duration || 60);

  const liveStats = useMemo(() => {
    if (!currentSnapshot || !currentSnapshot.nodes) {
      return { totalThroughput: 0, avgLatency: 0, maxUtil: 0, maxQueue: 0, hotNodes: 0 };
    }
    const nodesMap = currentSnapshot.nodes as Record<string, any>;
    const nodeVals = Object.values(nodesMap);
    if (nodeVals.length === 0) {
      return { totalThroughput: 0, avgLatency: 0, maxUtil: 0, maxQueue: 0, hotNodes: 0 };
    }

    let maxTput = 0;
    let sumLat = 0;
    let maxU = 0;
    let maxQ = 0;
    let hot = 0;

    for (const n of nodeVals) {
      const t = n.throughput || 0;
      const l = n.latency || 0;
      const u = n.utilization || 0;
      const q = n.queue_depth || 0;

      if (t > maxTput) maxTput = t;
      sumLat += l;
      if (u > maxU) maxU = u;
      if (q > maxQ) maxQ = q;
      if (u > 0.85 || q > 20) hot++;
    }

    return {
      totalThroughput: Math.round(maxTput),
      avgLatency: +(sumLat / nodeVals.length).toFixed(1),
      maxUtil: +(maxU * 100).toFixed(1),
      maxQueue: +maxQ.toFixed(1),
      hotNodes: hot,
    };
  }, [currentSnapshot]);

  // Downsampled series for Recharts (caps at ~120 points for snappy rendering)
  const chartData = useMemo(() => {
    if (timeSeries.length === 0) return [];
    const stride = Math.max(1, Math.floor(timeSeries.length / 120));
    const points: { time: number; throughput: number; latency: number; maxQueue: number; errorPct: number }[] = [];
    for (let i = 0; i < timeSeries.length; i += stride) {
      const snap = timeSeries[i];
      const vals = Object.values((snap.nodes || {}) as Record<string, any>);
      let maxT = 0;
      let sumL = 0;
      let maxQ = 0;
      let maxE = 0;
      for (const v of vals) {
        if ((v.throughput || 0) > maxT) maxT = v.throughput || 0;
        sumL += v.latency || 0;
        if ((v.queue_depth || 0) > maxQ) maxQ = v.queue_depth || 0;
        if ((v.error_rate || 0) > maxE) maxE = v.error_rate || 0;
      }
      points.push({
        time: Number((snap.timestamp ?? i).toFixed(1)),
        throughput: Math.round(maxT),
        latency: vals.length ? Number((sumL / vals.length).toFixed(1)) : 0,
        maxQueue: Number(maxQ.toFixed(1)),
        errorPct: Number((maxE * 100).toFixed(2)),
      });
    }
    return points;
  }, [timeSeries]);

  if (!results) return null;

  const stepBySeconds = (deltaSeconds: number) => {
    if (timeSeries.length === 0) return;
    const targetTime = currentTimestamp + deltaSeconds;
    let closestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < timeSeries.length; i++) {
      const diff = Math.abs((timeSeries[i].timestamp ?? i) - targetTime);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }
    setCurrentIndex(closestIdx);
    if (closestIdx >= timeSeries.length - 1) {
      setHasCompleted(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsPlaying(true);
  };

  const handleSkipToEnd = () => {
    setIsPlaying(false);
    setCurrentIndex(timeSeries.length - 1);
    setHasCompleted(true);
  };

  const handleClose = () => {
    clearSimulationMetrics();
    onClose();
  };

  const formatClock = (sec: number) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    const tenths = Math.floor((s % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}.${tenths}s`;
  };

  const progressPercent = totalDuration > 0
    ? Math.min(100, Math.round((currentTimestamp / totalDuration) * 100))
    : 0;

  const isAtEnd = currentIndex >= timeSeries.length - 1;
  const isSimulationFinished = hasCompleted || isAtEnd;

  const tabs = [
    { id: 'metrics' as const, label: 'Run Summary', icon: BarChart3 },
    { id: 'charts' as const, label: 'Time-Series Charts', icon: LineChartIcon },
    {
      id: 'bottlenecks' as const,
      label: `Bottlenecks${bottlenecks.length > 0 ? ` (${bottlenecks.length})` : ''}`,
      icon: AlertTriangle,
    },
    { id: 'nodes' as const, label: 'Per-Component', icon: Server },
    { id: 'cost' as const, label: 'Cost Breakdown', icon: DollarSign },
  ];

  return (
    <div
      className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#080808] text-slate-800 dark:text-slate-100 flex flex-col shadow-2xl transition-all"
      style={{ maxHeight: isCollapsed ? '46px' : '460px' }}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0c0c0c] shrink-0">
        <div className="flex items-center gap-3 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={cn(
                'w-2 h-2 rounded-full',
                !isSimulationFinished
                  ? 'bg-emerald-500 dark:bg-emerald-400 animate-ping'
                  : 'bg-blue-600 dark:bg-blue-400'
              )}
            />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {!isSimulationFinished
                ? `Running (${progressPercent}%)`
                : 'Simulation Completed'}
            </span>
          </div>

          {isSimulationFinished ? (
            <div className="flex gap-0.5 border-l border-slate-200 dark:border-white/10 pl-3">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setIsCollapsed(false);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap',
                    activeTab === tab.id
                      ? 'bg-slate-200/80 dark:bg-white/10 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  )}
                >
                  <tab.icon size={12} />
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-white/10 pl-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                Live Telemetry Streaming...
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isSimulationFinished && (
            <button
              onClick={handleSkipToEnd}
              className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-[11px] font-semibold flex items-center gap-1 transition-all"
              title="Skip to final summary & cost"
            >
              <FastForward size={12} />
              <span>Skip to Summary</span>
            </button>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            title={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {isCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={handleClose}
            className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            title="Close results"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Expanded Playback & Body */}
      {!isCollapsed && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {timeSeries.length > 0 && (
            <div className="bg-slate-50 dark:bg-[#111111] border-b border-slate-200 dark:border-white/10 px-4 py-2 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-white dark:bg-black/40 p-1 rounded-xl border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none">
                  <button
                    onClick={handleRestart}
                    className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                    title="Restart from 00:00"
                  >
                    <RotateCcw size={13} />
                  </button>

                  <button
                    onClick={() => stepBySeconds(-5)}
                    className="px-2 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-[10px] font-bold flex items-center gap-0.5"
                    title="Step backward 5s"
                  >
                    <SkipBack size={11} /> -5s
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={cn(
                      'px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm',
                      isPlaying
                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 hover:bg-amber-500/30 border border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40'
                    )}
                  >
                    {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    onClick={() => stepBySeconds(5)}
                    className="px-2 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-[10px] font-bold flex items-center gap-0.5"
                    title="Step forward 5s"
                  >
                    +5s <SkipForward size={11} />
                  </button>
                </div>

                <div className="flex items-center gap-2 bg-white dark:bg-black/60 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono shadow-sm dark:shadow-none">
                  <Timer size={14} className="text-blue-500 dark:text-blue-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white tracking-wider">
                    {formatClock(currentTimestamp)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    / {formatClock(totalDuration)}
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1 bg-white dark:bg-black/40 px-1 py-0.5 rounded-lg border border-slate-200 dark:border-white/5 text-[10px] shadow-sm dark:shadow-none">
                  {[1, 2, 5, 10].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => setPlaybackSpeed(spd)}
                      className={cn(
                        'px-1.5 py-0.5 rounded font-mono font-bold transition-all',
                        playbackSpeed === spd
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      )}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 max-w-md flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500">0s</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, timeSeries.length - 1)}
                  value={currentIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    const idx = Number(e.target.value);
                    setCurrentIndex(idx);
                    if (idx >= timeSeries.length - 1) setHasCompleted(true);
                  }}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <span className="text-[10px] font-mono text-slate-500">
                  {Math.round(totalDuration)}s
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                <div className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-blue-700 dark:text-blue-300">
                  <span className="text-[9px] uppercase tracking-wider text-blue-600 dark:text-blue-400/80 mr-1">RPS:</span>
                  <strong>{liveStats.totalThroughput.toLocaleString()}</strong>
                </div>

                <div className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  <span className="text-[9px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400/80 mr-1">Lat:</span>
                  <strong>{liveStats.avgLatency}</strong> ms
                </div>

                {liveStats.hotNodes > 0 && (
                  <div className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-300 flex items-center gap-1 font-sans text-[10px] font-bold">
                    <Flame size={12} className="text-red-500 dark:text-red-400" />
                    Load High
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {!isSimulationFinished ? (
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
                      <Activity size={14} />
                      Simulating traffic stream across components ({formatClock(currentTimestamp)} of {formatClock(totalDuration)})
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-200 dark:border-white/5">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-150 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MetricCard
                    label="Instant Traffic"
                    value={`${liveStats.totalThroughput.toLocaleString()} req/s`}
                    icon={<Zap size={14} className="text-blue-500 dark:text-blue-400" />}
                  />
                  <MetricCard
                    label="Avg Node Latency"
                    value={`${liveStats.avgLatency} ms`}
                    icon={<Clock size={14} className="text-emerald-500 dark:text-emerald-400" />}
                  />
                  <MetricCard
                    label="Peak Component Util"
                    value={`${liveStats.maxUtil}%`}
                    icon={<Activity size={14} className="text-amber-500 dark:text-amber-400" />}
                    highlight={liveStats.maxUtil > 85}
                  />
                  <MetricCard
                    label="Peak Queue Depth"
                    value={`${liveStats.maxQueue} reqs`}
                    icon={<Server size={14} className="text-purple-500 dark:text-purple-400" />}
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-xs text-blue-900 dark:text-blue-200">
                  <div className="flex items-center gap-2.5">
                    <Info size={16} className="text-blue-500 dark:text-blue-400 shrink-0" />
                    <span>
                      Canvas nodes and edges are updating live. Full charts, bottleneck diagnostics, and cost breakdown will unlock once the clock finishes.
                    </span>
                  </div>
                  <Button
                    size="sm"
                    onClick={handleSkipToEnd}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 ml-3"
                  >
                    Finish Now
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 shrink-0" />
                    <span>
                      Simulation completed ({Math.round(totalDuration)}s • {(summary.total_requests || 0).toLocaleString()} total requests).
                    </span>
                  </div>
                  <button
                    onClick={handleRestart}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 hover:bg-emerald-200 dark:hover:bg-emerald-500/30 text-emerald-800 dark:text-emerald-200 font-semibold text-[11px] transition-colors"
                  >
                    <RotateCcw size={12} /> Replay
                  </button>
                </div>

                {activeTab === 'metrics' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      <MetricCard
                        label="Avg Throughput"
                        value={`${(summary.avg_throughput || 0).toLocaleString()} req/s`}
                        icon={<Zap size={14} className="text-blue-400" />}
                      />
                      <MetricCard
                        label="Peak Throughput"
                        value={`${(summary.peak_throughput || 0).toLocaleString()} req/s`}
                        icon={<Zap size={14} className="text-emerald-400" />}
                      />
                      <MetricCard
                        label="End-to-End Avg"
                        value={`${(summary.avg_latency || 0).toFixed(1)} ms`}
                        icon={<Clock size={14} className="text-amber-400" />}
                      />
                      <MetricCard
                        label="P95 Latency"
                        value={`${(summary.p95_latency || 0).toFixed(1)} ms`}
                        icon={<Clock size={14} className="text-orange-400" />}
                      />
                      <MetricCard
                        label="P99 Latency"
                        value={`${(summary.p99_latency || 0).toFixed(1)} ms`}
                        icon={<Clock size={14} className="text-red-400" />}
                      />
                      <MetricCard
                        label="Error Rate"
                        value={`${((summary.overall_error_rate || 0) * 100).toFixed(2)}%`}
                        icon={<AlertTriangle size={14} className="text-red-400" />}
                        highlight={summary.overall_error_rate > 0.01}
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'charts' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Throughput (req/s) &amp; Max Queue Depth
                      </div>
                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                            <XAxis dataKey="time" tick={{ fontSize: 10 }} unit="s" />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip
                              contentStyle={{ fontSize: '11px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc' }}
                            />
                            <ReferenceLine x={Number(currentTimestamp.toFixed(1))} stroke="#3b82f6" strokeDasharray="3 3" />
                            <Area type="monotone" dataKey="throughput" name="Peak RPS" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                            <Area type="monotone" dataKey="maxQueue" name="Max Queue" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Average Node Latency (ms) &amp; Error Rate (%)
                      </div>
                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                            <XAxis dataKey="time" tick={{ fontSize: 10 }} unit="s" />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip
                              contentStyle={{ fontSize: '11px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc' }}
                            />
                            <ReferenceLine x={Number(currentTimestamp.toFixed(1))} stroke="#10b981" strokeDasharray="3 3" />
                            <Line type="monotone" dataKey="latency" name="Latency (ms)" stroke="#10b981" dot={false} strokeWidth={2} />
                            <Line type="monotone" dataKey="errorPct" name="Error (%)" stroke="#ef4444" dot={false} strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'bottlenecks' && (
                  <div className="space-y-2">
                    {bottlenecks.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2">
                          <Zap size={20} />
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-300">No bottlenecks detected</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Your architecture comfortably handles the configured traffic load.
                        </p>
                      </div>
                    ) : (
                      bottlenecks.map((b: any, i: number) => (
                        <div
                          key={i}
                          className={cn(
                            'p-3 rounded-xl border flex gap-3',
                            b.severity === 'high'
                              ? 'bg-red-500/5 border-red-500/20'
                              : 'bg-amber-500/5 border-amber-500/20'
                          )}
                        >
                          <AlertTriangle
                            size={16}
                            className={
                              b.severity === 'high'
                                ? 'text-red-500 dark:text-red-400 shrink-0 mt-0.5'
                                : 'text-amber-500 dark:text-amber-400 shrink-0 mt-0.5'
                            }
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-200">
                              {nodeLabelMap[b.node_id] || b.node_label}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{b.reason}</p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              <strong>Impact:</strong> {b.impact}
                            </p>
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                              <strong>Suggested Fix:</strong> {b.mitigation}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'nodes' && (
                  <div className="overflow-x-auto border border-slate-200 dark:border-white/5 rounded-xl">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400">
                          <th className="text-left py-2 px-3 font-semibold">Component</th>
                          <th className="text-right py-2 px-3 font-semibold">Throughput</th>
                          <th className="text-right py-2 px-3 font-semibold">Avg Latency</th>
                          <th className="text-right py-2 px-3 font-semibold">P95 Latency</th>
                          <th className="text-right py-2 px-3 font-semibold">Utilisation</th>
                          <th className="text-right py-2 px-3 font-semibold">Max Queue</th>
                          <th className="text-right py-2 px-3 font-semibold">Error Rate</th>
                          <th className="text-center py-2 px-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                        {Object.entries(nodeMetrics).map(([nodeId, metrics]: [string, any]) => {
                          const isBottleneck = bottleneckLookup.has(nodeId);
                          const util = metrics.avg_utilization || 0;
                          return (
                            <tr key={nodeId} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                              <td className="py-2 px-3 text-slate-800 dark:text-slate-200 font-medium">
                                <span>{nodeLabelMap[nodeId] || nodeId}</span>
                                <span className="ml-1.5 text-[9px] font-mono text-slate-400">{nodeId}</span>
                              </td>
                              <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300 font-mono">
                                {(metrics.avg_throughput || 0).toFixed(0)} req/s
                              </td>
                              <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300 font-mono">
                                {(metrics.avg_latency || 0).toFixed(1)} ms
                              </td>
                              <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300 font-mono">
                                {(metrics.p95_latency || 0).toFixed(1)} ms
                              </td>
                              <td
                                className={cn(
                                  'py-2 px-3 text-right font-mono font-medium',
                                  util > 0.85
                                    ? 'text-red-500 dark:text-red-400'
                                    : util > 0.7
                                    ? 'text-amber-500 dark:text-amber-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                )}
                              >
                                {(util * 100).toFixed(1)}%
                              </td>
                              <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300 font-mono">
                                {(metrics.max_queue_depth || 0).toFixed(1)}
                              </td>
                              <td
                                className={cn(
                                  'py-2 px-3 text-right font-mono',
                                  (metrics.avg_error_rate || 0) > 0.01 ? 'text-red-500 dark:text-red-400 font-semibold' : 'text-slate-600 dark:text-slate-300'
                                )}
                              >
                                {((metrics.avg_error_rate || 0) * 100).toFixed(2)}%
                              </td>
                              <td className="py-2 px-3 text-center">
                                {isBottleneck ? (
                                  <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20">
                                    Bottleneck
                                  </span>
                                ) : (
                                  <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                    Normal
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'cost' && (
                  <div>
                    {costItems.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-8">No cost data available</p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          {costItems.map((item: any, i: number) => (
                            <div
                              key={i}
                              className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5"
                            >
                              <div>
                                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{item.component_label}</p>
                                <p className="text-[11px] text-slate-500">{item.resource_description}</p>
                              </div>
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-200 font-mono">
                                ${item.monthly_cost.toFixed(2)}/mo
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50 dark:bg-blue-500/5 border border-blue-200 dark:border-blue-500/20">
                            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">Estimated Monthly Total</span>
                            <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                              ${(cost?.total_monthly || 0).toFixed(2)}/mo
                            </span>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex flex-col">
                          <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
                            Monthly Spend by Component (USD)
                          </div>
                          <div className="h-44 w-full flex-1">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={costItems} layout="vertical" margin={{ left: 10, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                                <XAxis type="number" tick={{ fontSize: 10 }} unit="$" />
                                <YAxis type="category" dataKey="component_label" width={110} tick={{ fontSize: 10 }} />
                                <Tooltip
                                  contentStyle={{ fontSize: '11px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#f8fafc' }}
                                />
                                <Bar dataKey="monthly_cost" name="Monthly ($)" radius={[0, 4, 4, 0]}>
                                  {costItems.map((_: any, idx: number) => (
                                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'p-3 rounded-xl border transition-all',
        highlight
          ? 'bg-red-500/5 border-red-500/20 text-red-600 dark:text-red-400'
          : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/5'
      )}
    >
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">{value}</p>
    </div>
  );
}
