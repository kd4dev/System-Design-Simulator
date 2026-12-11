'use client';
import React, { useState, useEffect } from 'react';
import { Button } from './button';
import { Input } from './input';
import { useProjectStore } from '../../stores/project-store';
import { templatesApi, projectsApi } from '../../lib/api-services';
import { Template } from '../../types/api';
import { useRouter } from 'next/navigation';
import { Sparkles, Layers, Box, X } from 'lucide-react';

import { toast } from '../../stores/toast-store';

export function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('blank');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const list = await templatesApi.list();
        setTemplates(list);
      } catch {
        // Fallback: templates list non-critical for modal
      }
    }
    load();
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      let initialArch: Record<string, any> = {
        schemaVersion: '1.0',
        nodes: [],
        edges: [],
        settings: { trafficPattern: { type: 'constant', rate: 1000 }, duration: 60 },
      };

      if (selectedTemplateId !== 'blank') {
        const selected = templates.find((t) => t.id === selectedTemplateId);
        if (selected?.architecture) {
          initialArch = selected.architecture;
        }
      }

      const project = await projectsApi.create(name.trim(), desc.trim(), initialArch);
      toast.success(`Project "${project.name}" created`);
      useProjectStore.getState().fetchProjects();
      router.push(`/editor/${project.id}`);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to create project.');
      toast.error(e.message || 'Failed to create project.');
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150 select-none">
      <div className="bg-white dark:bg-[#11131a] border border-slate-200 dark:border-[#1e2330] p-6 rounded-2xl w-full max-w-lg shadow-2xl text-slate-800 dark:text-zinc-100 relative animate-in zoom-in-95 duration-150">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-colors z-10"
        >
          <X size={16} />
        </button>

        <div className="relative z-10">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider mb-2">
            <Sparkles size={13} className="text-blue-500 dark:text-blue-400" />
            <span>New Architecture</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">Create Workspace</h2>
          <p className="text-slate-500 dark:text-zinc-400 mb-6 text-xs leading-relaxed">
            Initialize an architecture project in your cloud workspace.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Architecture Name <span className="text-rose-500 dark:text-rose-400">*</span>
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Distributed Video Transcoder"
                autoFocus
                className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-xs h-9 text-slate-900 dark:text-zinc-100 rounded-lg placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Description <span className="text-slate-400 dark:text-zinc-500 text-[10px] ml-1">(Optional)</span>
              </label>
              <Input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Traffic objectives, latency SLA, bottleneck mitigation..."
                className="bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-xs h-9 text-slate-900 dark:text-zinc-100 rounded-lg placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-2">
                Starting Topology
              </label>
              <div className="grid grid-cols-2 gap-2.5 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedTemplateId('blank')}
                  className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                    selectedTemplateId === 'blank'
                      ? 'bg-slate-100 dark:bg-zinc-800 border-slate-400 dark:border-zinc-500 text-slate-900 dark:text-zinc-100 shadow-sm'
                      : 'bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700/80 hover:bg-slate-50 dark:hover:bg-[#151924]'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg mt-0.5 ${selectedTemplateId === 'blank' ? 'bg-slate-200 dark:bg-zinc-700 text-slate-900 dark:text-white' : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'}`}>
                    <Box size={14} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-zinc-200">Blank Canvas</div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500 mt-0.5">Start from scratch</div>
                  </div>
                </button>

                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(t.id)}
                    className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                      selectedTemplateId === t.id
                        ? 'bg-slate-100 dark:bg-zinc-800 border-slate-400 dark:border-zinc-500 text-slate-900 dark:text-zinc-100 shadow-sm'
                        : 'bg-white dark:bg-[#0a0c12] border-slate-200 dark:border-[#1e2330] text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700/80 hover:bg-slate-50 dark:hover:bg-[#151924]'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg mt-0.5 ${selectedTemplateId === t.id ? 'bg-slate-200 dark:bg-zinc-700 text-slate-900 dark:text-white' : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'}`}>
                      <Layers size={14} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-zinc-200 truncate">{t.name}</div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 mt-0.5 truncate">{t.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 text-xs text-rose-500 dark:text-rose-400 bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/20 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> {error}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-[#1e2330] flex justify-end gap-2">
            <Button 
              variant="ghost" 
              onClick={onClose} 
              disabled={isCreating} 
              className="text-xs text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800/60 rounded-lg px-4 h-8"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-semibold rounded-lg px-5 h-8 transition-colors shadow-sm"
            >
              {isCreating ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
