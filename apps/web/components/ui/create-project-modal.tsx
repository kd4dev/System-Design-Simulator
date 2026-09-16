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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300 select-none">
      <div className="bg-[#0a0a0a] border border-white/10 p-8 rounded-[2rem] w-full max-w-xl shadow-2xl scale-in-95 duration-300 text-slate-100 relative overflow-hidden">
        
        {/* Decorative background glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors z-10"
        >
          <X size={20} />
        </button>

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-widest mb-3">
            <Sparkles size={14} className="animate-pulse" /> New Architecture
          </div>
          <h2 className="text-3xl font-bold mb-2 tracking-tight">Create Workspace</h2>
          <p className="text-slate-400 mb-8 text-sm">
            Design, simulate, and stress-test distributed architectures.
          </p>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Project Name <span className="text-red-400">*</span>
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Distributed Video Transcoder"
                autoFocus
                className="bg-white/5 border-white/10 text-sm h-12 text-white rounded-xl focus:border-blue-500/50 transition-all placeholder:text-slate-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Description <span className="text-slate-500 text-xs font-normal ml-1">(Optional)</span>
              </label>
              <Input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Primary traffic goals, resilience requirements..."
                className="bg-white/5 border-white/10 text-sm h-12 text-white rounded-xl focus:border-blue-500/50 transition-all placeholder:text-slate-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Starting Template
              </label>
              <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedTemplateId('blank')}
                  className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all duration-300 ${
                    selectedTemplateId === 'blank'
                      ? 'bg-blue-500/10 border-blue-500/50 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]'
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/20 hover:bg-white/10'
                  }`}
                >
                  <div className={`p-2 rounded-xl mt-0.5 ${selectedTemplateId === 'blank' ? 'bg-blue-500/20 text-blue-400' : 'bg-white/10 text-slate-400'}`}>
                    <Box size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-200">Blank Canvas</div>
                    <div className="text-[11px] text-slate-500 mt-1">Start from scratch</div>
                  </div>
                </button>

                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(t.id)}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all duration-300 ${
                      selectedTemplateId === t.id
                        ? 'bg-blue-500/10 border-blue-500/50 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]'
                        : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    <div className={`p-2 rounded-xl mt-0.5 ${selectedTemplateId === t.id ? 'bg-blue-500/20 text-blue-400' : 'bg-white/10 text-slate-400'}`}>
                      <Layers size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-200 truncate">{t.name}</div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">{t.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-6 text-sm text-red-400 bg-red-500/10 px-4 py-3 rounded-xl border border-red-500/20 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> {error}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/10 flex justify-end gap-3">
            <Button 
              variant="ghost" 
              onClick={onClose} 
              disabled={isCreating} 
              className="text-sm text-slate-400 hover:text-white hover:bg-white/10 rounded-xl px-6"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-white hover:bg-slate-200 text-black min-w-[140px] text-sm font-bold rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all duration-300"
            >
              {isCreating ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
