'use client';
import React, { useState } from 'react';
import { getComponentsByCategory, COMPONENT_DEFINITIONS, getComponentIcon } from '../../features/architecture/component-registry';
import { useEditorStore } from '../../stores/editor-store';
import { useReactFlow } from '@xyflow/react';
import { ComponentType } from '../../types/editor';
import { Search, GripVertical, ChevronRight, PanelLeftClose } from 'lucide-react';

const categoryAccents: Record<string, string> = {
  traffic: 'text-blue-400 border-blue-500/20',
  compute: 'text-emerald-400 border-emerald-500/20',
  storage: 'text-violet-400 border-violet-500/20',
  performance: 'text-rose-400 border-rose-500/20',
  other: 'text-amber-400 border-amber-500/20',
};

interface ComponentPaletteProps {
  onClose?: () => void;
}

export function ComponentPalette({ onClose }: ComponentPaletteProps = {}) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(getComponentsByCategory())));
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
      x: Math.max(260, window.innerWidth / 2 + offsetX),
      y: Math.max(100, window.innerHeight / 2 + offsetY),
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

const MVP_COMPONENT_TYPES = [
  'client',
  'load-balancer',
  'microservice',
  'redis',
  'postgresql',
  'message-queue',
  'external-api'
];

  const filterItems = (items: typeof COMPONENT_DEFINITIONS[ComponentType][]) => {
    const mvpItems = items.filter(item => MVP_COMPONENT_TYPES.includes(item.type));
    if (!search.trim()) return mvpItems;
    return mvpItems.filter(
      (item) =>
        item.label.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase())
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
    <aside className="w-60 border-r border-[#1e293b] bg-[#0a0e1a] flex flex-col h-full select-none z-10">
      {/* Header */}
      <div className="p-3 pb-2 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Components</h2>
          <p className="text-[10px] text-slate-500 mt-0.5">Drag or click to add</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Collapse Component Palette"
          >
            <PanelLeftClose size={15} />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-2 text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Filter components..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-7 pr-3 py-1.5 text-[11px] rounded-lg border border-[#1e293b] bg-[#0f1629] text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
          />
        </div>
      </div>

      {/* Component List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1 custom-scrollbar">
        {totalFiltered === 0 && search && (
          <div className="text-center py-8">
            <Search size={20} className="mx-auto text-slate-600 mb-2" />
            <p className="text-[11px] text-slate-500">No components match &quot;{search}&quot;</p>
          </div>
        )}
        {Object.entries(categories).map(([category, items]) => {
          const filtered = filterItems(items);
          if (filtered.length === 0) return null;
          const accent = categoryAccents[category] || categoryAccents.other;
          const isExpanded = expandedCategories.has(category);

          return (
            <div key={category}>
              <button
                onClick={() => toggleCategory(category)}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md hover:bg-slate-800/40 transition-colors ${accent.split(' ')[0]}`}
              >
                <ChevronRight size={10} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                {category}
                <span className="ml-auto text-slate-600 font-normal">{filtered.length}</span>
              </button>
              {isExpanded && (
                <div className="mt-0.5 space-y-0.5 ml-1">
                  {filtered.map((item) => {
                    const Icon = getComponentIcon(item.icon);
                    return (
                      <div
                        key={item.type}
                        className="group flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-transparent hover:border-[#1e293b] hover:bg-[#141c32] cursor-grab active:cursor-grabbing transition-colors duration-150"
                        draggable={true}
                        onDragStart={(e) => onDragStart(e, item.type)}
                        onDragEnd={onDragEnd}
                        onClick={() => onClickAdd(item.type)}
                        title={item.description}
                      >
                        <div
                          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 bg-slate-800/60 pointer-events-none"
                          style={{ color: item.color }}
                        >
                          <Icon size={13} />
                        </div>
                        <div className="flex flex-col pointer-events-none min-w-0 flex-1">
                          <span className="text-[11px] font-medium text-slate-300 truncate leading-tight">
                            {item.label}
                          </span>
                          <span className="text-[9px] text-slate-600 truncate">
                            {item.description}
                          </span>
                        </div>
                        <GripVertical size={10} className="text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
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
