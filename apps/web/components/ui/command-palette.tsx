'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useEditorStore } from '../../stores/editor-store';
import { COMPONENT_DEFINITIONS } from '../../features/architecture/component-registry';
import { ComponentType } from '../../types/editor';
import { toast } from '../../stores/toast-store';
import { 
  Search, 
  Folder, 
  LayoutTemplate, 
  BookOpen, 
  GitCompare, 
  Save, 
  Undo, 
  Redo, 
  Download, 
  PlusCircle, 
  Cpu, 
  Database, 
  Zap, 
  ShieldCheck, 
  DollarSign, 
  Sparkles,
  Command,
  X
} from 'lucide-react';

interface PaletteItem {
  id: string;
  title: string;
  category: string;
  icon: React.ReactNode;
  shortcut?: string;
  action: () => void;
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const isEditor = pathname.startsWith('/editor/');

  // Global keydown listener for Cmd/Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Helper to add node in editor
  const addEditorNode = (type: ComponentType) => {
    const def = COMPONENT_DEFINITIONS[type];
    if (!def) return;
    const newNode = {
      id: `node_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: 'custom',
      position: {
        x: 250 + Math.floor(Math.random() * 80),
        y: 180 + Math.floor(Math.random() * 80),
      },
      data: {
        label: def.label,
        componentType: type,
        config: { ...def.defaultConfig },
        status: 'idle',
      },
    };
    useEditorStore.getState().addNode(newNode);
    toast.info(`Added ${def.label} to canvas`);
  };

  const commands: PaletteItem[] = useMemo(() => {
    const items: PaletteItem[] = [
      // Navigation
      {
        id: 'nav-projects',
        title: 'Go to Architectures',
        category: 'Navigation',
        icon: <Folder size={15} className="text-blue-400" />,
        action: () => router.push('/projects'),
      },
      {
        id: 'nav-templates',
        title: 'Explore Architecture Templates',
        category: 'Navigation',
        icon: <LayoutTemplate size={15} className="text-purple-400" />,
        action: () => router.push('/templates'),
      },
      {
        id: 'nav-learn',
        title: 'Open Engineering Learning Hub',
        category: 'Navigation',
        icon: <BookOpen size={15} className="text-emerald-400" />,
        action: () => router.push('/learn'),
      },
      {
        id: 'nav-compare',
        title: 'Compare Simulation Runs',
        category: 'Navigation',
        icon: <GitCompare size={15} className="text-amber-400" />,
        action: () => router.push('/simulations/compare'),
      },
    ];

    if (isEditor) {
      items.push(
        // Editor Actions
        {
          id: 'act-save',
          title: 'Save Architecture to Cloud',
          category: 'Actions',
          icon: <Save size={15} className="text-emerald-400" />,
          shortcut: '⌘S',
          action: () => {
            const isDirty = useEditorStore.getState().isDirty;
            if (!isDirty) {
              toast.info('No unsaved changes');
            } else {
              toast.info('Autosave will persist changes');
            }
          },
        },
        {
          id: 'act-undo',
          title: 'Undo Last Action',
          category: 'Actions',
          icon: <Undo size={15} className="text-slate-400" />,
          shortcut: '⌘Z',
          action: () => useEditorStore.getState().undo(),
        },
        {
          id: 'act-redo',
          title: 'Redo Action',
          category: 'Actions',
          icon: <Redo size={15} className="text-slate-400" />,
          shortcut: '⌘⇧Z',
          action: () => useEditorStore.getState().redo(),
        },
        {
          id: 'act-export',
          title: 'Export Architecture as JSON',
          category: 'Actions',
          icon: <Download size={15} className="text-blue-400" />,
          action: () => {
            const arch = useEditorStore.getState().getSerializableArchitecture();
            const blob = new Blob([JSON.stringify(arch, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `architecture_${Date.now()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Architecture exported');
          },
        },
        // Component additions
        {
          id: 'add-load-balancer',
          title: 'Add Load Balancer',
          category: 'Add Component',
          icon: <PlusCircle size={15} className="text-blue-400" />,
          action: () => addEditorNode('load-balancer'),
        },
        {
          id: 'add-redis',
          title: 'Add Redis In-Memory Cache',
          category: 'Add Component',
          icon: <Zap size={15} className="text-rose-400" />,
          action: () => addEditorNode('redis'),
        },
        {
          id: 'add-postgres',
          title: 'Add PostgreSQL Database',
          category: 'Add Component',
          icon: <Database size={15} className="text-purple-400" />,
          action: () => addEditorNode('postgresql'),
        },
        {
          id: 'add-server',
          title: 'Add Compute Server',
          category: 'Add Component',
          icon: <Cpu size={15} className="text-emerald-400" />,
          action: () => addEditorNode('server'),
        },
        {
          id: 'add-microservice',
          title: 'Add Microservice Instance',
          category: 'Add Component',
          icon: <PlusCircle size={15} className="text-emerald-400" />,
          action: () => addEditorNode('microservice'),
        },
        {
          id: 'add-gateway',
          title: 'Add API Gateway',
          category: 'Add Component',
          icon: <PlusCircle size={15} className="text-blue-400" />,
          action: () => addEditorNode('api-gateway'),
        },
        {
          id: 'add-kafka',
          title: 'Add Kafka Event Stream',
          category: 'Add Component',
          icon: <PlusCircle size={15} className="text-amber-400" />,
          action: () => addEditorNode('kafka'),
        }
      );
    }

    return items;
  }, [isEditor, router]);

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.toLowerCase();
    return commands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q)
    );
  }, [commands, query]);

  const handleSelect = (cmd: PaletteItem) => {
    cmd.action();
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        handleSelect(filteredCommands[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-start justify-center z-[150] pt-[15vh] p-4 animate-in fade-in duration-200"
      onClick={() => setIsOpen(false)}
    >
      <div 
        className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-slate-100 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search size={16} className="text-slate-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search actions... (Esc to close)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] text-slate-500 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
            ESC
          </kbd>
        </div>

        {/* Command list */}
        <div className="max-h-[360px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {filteredCommands.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No matching commands found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  onClick={() => handleSelect(cmd)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-colors text-left ${
                    isSelected ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                      {cmd.icon}
                    </div>
                    <span className="font-medium truncate">{cmd.title}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] uppercase font-bold text-slate-500 px-1.5 py-0.5 rounded bg-white/5">
                      {cmd.category}
                    </span>
                    {cmd.shortcut && (
                      <kbd className="text-[10px] font-mono text-slate-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/10">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-white/5 bg-black/40 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>Use <kbd className="font-mono text-[10px] bg-white/5 px-1 py-0.5 rounded">↑</kbd> <kbd className="font-mono text-[10px] bg-white/5 px-1 py-0.5 rounded">↓</kbd> to navigate</span>
            <span><kbd className="font-mono text-[10px] bg-white/5 px-1 py-0.5 rounded">↵</kbd> to select</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Command size={12} />
            <span>Command Palette</span>
          </div>
        </div>
      </div>
    </div>
  );
}
