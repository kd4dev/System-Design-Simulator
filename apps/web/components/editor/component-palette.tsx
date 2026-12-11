'use client';
import React, { useState } from 'react';
import { getComponentsByCategory, COMPONENT_DEFINITIONS, getComponentIcon } from '../../features/architecture/component-registry';
import { useEditorStore } from '../../stores/editor-store';
import { useReactFlow } from '@xyflow/react';
import { ComponentType } from '../../types/editor';
import { Search, GripVertical, ChevronRight, PanelLeftClose, Plus, X } from 'lucide-react';

const categoryLabels: Record<string, string> = {
  traffic: 'Traffic & Ingress',
  compute: 'Compute & Services',
  storage: 'Storage & State',
  performance: 'Caching & Limits',
  other: 'Messaging & APIs',
};

const categoryAccents: Record<string, { text: string; bg: string; dot: string }> = {
  traffic: { text: 'text-blue-400', bg: 'bg-blue-500/10', dot: 'bg-blue-400' },
  compute: { text: 'text-emerald-400', bg: 'bg-emerald-500/10', dot: 'bg-emerald-400' },
  storage: { text: 'text-purple-400', bg: 'bg-purple-500/10', dot: 'bg-purple-400' },
  performance: { text: 'text-rose-400', bg: 'bg-rose-500/10', dot: 'bg-rose-400' },
  other: { text: 'text-amber-400', bg: 'bg-amber-500/10', dot: 'bg-amber-400' },
};

interface ComponentPaletteProps {
  onClose?: () => void;
}

export function ComponentPalette({ onClose }: ComponentPaletteProps = {}) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(Object.keys(getComponentsByCategory()))
  );
  const categories = getComponentsByCategory();
  const setDraggedType = useEditorStore((s) => s.setDraggedType);
  const { screenToFlowPosition } = useReactFlow();

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('text/plain', nodeType);
    event.dataTransfer.effectAllowed = 'move';
    setDraggedType(nodeType as ComponentType);
  };

  const onDragEnd = () => {
    // Delay clearing draggedType so onDrop can safely access it as a fallback
    setTimeout(() => {
      setDraggedType(null);
    }, 200);
  };

  const onClickAdd = (nodeType: string) => {
    const def = COMPONENT_DEFINITIONS[nodeType as ComponentType];
    if (!def) return;
    const existingNodes = useEditorStore.getState().nodes;
    const count = existingNodes.length;
    
    // Stagger placement so newly clicked nodes cascade across the canvas and never occlude each other
    const step = count % 8;
    const offsetX = (step * 50) - 140;
    const offsetY = (step * 40) - 100;
    const position = screenToFlowPosition({
      x: Math.max(280, window.innerWidth / 2 + offsetX),
      y: Math.max(120, window.innerHeight / 2 + offsetY),
    });

    const newNode = {
      id: `node_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: 'custom',
      position,
      data: {
        label: def.label,
        componentType: nodeType,
        config: { ...def.defaultConfig },
        status: 'idle',
      },
    };
    useEditorStore.getState().addNode(newNode);
  };

  const filterItems = (items: typeof COMPONENT_DEFINITIONS[ComponentType][]) => {
    if (!search.trim()) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase()) ||
        item.type.toLowerCase().includes(search.toLowerCase())
    );
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  };

  const totalFiltered = Object.values(categories).reduce((sum, items) => sum + filterItems(items).length, 0);

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-[#1e2330] bg-white dark:bg-[#0c0e14] flex flex-col h-full select-none z-10 transition-colors">
      {/* Header */}
      <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-slate-200 dark:border-[#1e2330]/60">
        <div>
          <h2 className="text-[11px] font-bold text-slate-800 dark:text-zinc-300 uppercase tracking-wider font-mono">
            Component Library
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-zinc-500 mt-0.5">Drag to canvas or click to add</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/60 transition-colors"
            title="Collapse Component Palette"
          >
            <PanelLeftClose size={15} />
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="p-2.5 pb-2">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search components..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-7 pr-7 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-[#1e2330] bg-slate-50 dark:bg-[#12151d] text-slate-900 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-blue-500 dark:focus:border-zinc-500 focus:ring-1 focus:ring-blue-500/20 transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Component List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-2.5 custom-scrollbar">
        {totalFiltered === 0 && search && (
          <div className="text-center py-10 px-3">
            <Search size={22} className="mx-auto text-slate-400 dark:text-zinc-600 mb-2" />
            <p className="text-xs text-slate-700 dark:text-zinc-400 font-medium">No components found</p>
            <p className="text-[10px] text-slate-500 dark:text-zinc-500 mt-0.5">Nothing matches &quot;{search}&quot;</p>
            <button
              onClick={() => setSearch('')}
              className="mt-3 text-[11px] text-blue-500 dark:text-blue-400 hover:underline"
            >
              Clear search
            </button>
          </div>
        )}

        {Object.entries(categories).map(([category, items]) => {
          const filtered = filterItems(items);
          if (filtered.length === 0) return null;
          const accent = categoryAccents[category] || categoryAccents.other;
          const isExpanded = expandedCategories.has(category);
          const label = categoryLabels[category] || category;

          return (
            <div key={category} className="space-y-1">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800/40 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} />
                  <span>{label}</span>
                </div>
                <div className="flex items-center gap-1 text-slate-400 dark:text-zinc-500 font-mono text-[9px]">
                  <span>{filtered.length}</span>
                  <ChevronRight size={10} className={`transition-transform duration-150 ${isExpanded ? 'rotate-90' : ''}`} />
                </div>
              </button>

              {isExpanded && (
                <div className="space-y-1 pt-0.5">
                  {filtered.map((item) => {
                    const Icon = getComponentIcon(item.icon);
                    return (
                      <div
                        key={item.type}
                        className="group flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-slate-200/80 dark:border-[#1e2330]/60 bg-slate-50 dark:bg-[#12151e]/50 hover:bg-slate-100 dark:hover:bg-[#181d2a] hover:border-slate-300 dark:hover:border-zinc-700/60 cursor-grab active:cursor-grabbing transition-all duration-150 shadow-xs"
                        draggable={true}
                        onDragStart={(e) => onDragStart(e, item.type)}
                        onDragEnd={onDragEnd}
                        onClick={() => onClickAdd(item.type)}
                        title={`${item.label} — ${item.description}`}
                      >
                        <div
                          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-white dark:bg-zinc-900/90 border border-slate-200 dark:border-white/5 pointer-events-none shadow-xs"
                          style={{ color: item.color }}
                        >
                          <Icon size={13} />
                        </div>
                        <div className="flex flex-col pointer-events-none min-w-0 flex-1">
                          <span className="text-[11px] font-medium text-slate-800 dark:text-zinc-200 truncate leading-snug">
                            {item.label}
                          </span>
                          <span className="text-[9px] text-slate-500 dark:text-zinc-500 truncate leading-tight">
                            {item.description}
                          </span>
                        </div>
                        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-slate-400 dark:text-zinc-500">
                          <Plus size={11} className="mr-0.5" />
                          <GripVertical size={11} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
