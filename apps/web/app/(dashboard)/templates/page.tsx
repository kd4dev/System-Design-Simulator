'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Copy, Layers, ArrowRight, Sparkles, Search, X } from 'lucide-react';
import { templatesApi, projectsApi } from '../../../lib/api-services';
import { Template } from '../../../types/api';
import { toast } from '../../../stores/toast-store';
import { useRouter } from 'next/navigation';

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    async function load() {
      try {
        const list = await templatesApi.list();
        setTemplates(list);
      } catch (err) {
        console.error('Failed to load templates:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    templates.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return ['all', ...Array.from(set)];
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const matchesCat = selectedCategory === 'all' || t.category?.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch = !searchQuery.trim() || 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [templates, selectedCategory, searchQuery]);

  const handleUseTemplate = async (template: Template) => {
    setCloningId(template.id);
    try {
      const newProj = await projectsApi.create(
        template.name,
        template.description,
        template.architecture
      );
      toast.success(`Created project from "${template.name}"`);
      router.push(`/editor/${newProj.id}`);
    } catch (err: any) {
      const msg = err.message || 'Failed to initialize project from template.';
      toast.error(msg);
      setCloningId(null);
    }
  };

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-[#050505] text-slate-100">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 border-b border-white/5 pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles size={14} /> Production Blueprints
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
            System Architecture Templates
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Pre-configured distributed system designs with realistic queuing parameters, cache strategies, and microservices ready for simulation.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-3 text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-white/10 bg-[#0a0a0a] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-white/[0.02] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="py-24 text-center bg-[#0a0a0a] rounded-2xl border border-white/5 flex flex-col items-center">
            <Layers size={32} className="text-slate-600 mb-3" />
            <h3 className="text-sm font-semibold text-slate-300">No templates found</h3>
            <p className="text-xs text-slate-500 mt-1">Try changing your search or category filter</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((t) => {
              const nodeCount = t.architecture?.nodes?.length || 0;
              const edgeCount = t.architecture?.edges?.length || 0;
              const isCloning = cloningId === t.id;

              return (
                <Card
                  key={t.id}
                  className="p-6 bg-[#0a0a0a] border-white/5 hover:border-white/20 flex flex-col justify-between group transition-all duration-300 hover:shadow-2xl relative overflow-hidden rounded-2xl"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors pointer-events-none" />

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-white/5 text-blue-400 border border-blue-500/20">
                        {t.category || 'Architecture'}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {nodeCount} nodes • {edgeCount} edges
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-100 group-hover:text-white transition-colors mb-2">
                      {t.name}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed mb-6">
                      {t.description}
                    </p>
                  </div>

                  <Button
                    onClick={() => handleUseTemplate(t)}
                    disabled={isCloning}
                    className="w-full gap-2 text-xs bg-white hover:bg-slate-200 text-black font-semibold transition-all rounded-xl h-10 shadow-sm"
                  >
                    {isCloning ? (
                      <>Cloning Template...</>
                    ) : (
                      <>
                        <Copy size={14} /> Use Template <ArrowRight size={14} className="ml-auto opacity-60" />
                      </>
                    )}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}