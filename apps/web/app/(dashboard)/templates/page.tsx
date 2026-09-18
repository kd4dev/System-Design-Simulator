'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { templatesApi } from '../../../lib/api-services';
import { Template } from '../../../types/api';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { toast } from '../../../stores/toast-store';
import { Layers, Play, Loader2 } from 'lucide-react';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [usingId, setUsingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    templatesApi.list().then(setTemplates).catch(console.error).finally(() => setIsLoading(false));
  }, []);

  const handleUseTemplate = async (tmpl: Template) => {
    setUsingId(tmpl.id);
    try {
      const project = await templatesApi.use(tmpl.id, tmpl.name);
      toast.success(`Created project "${project.name}" from template`);
      router.push(`/editor/${project.id}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to use template');
    } finally {
      setUsingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#050505] text-slate-400">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-[#050505] text-slate-100">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 border-b border-white/5 pb-8">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
            <Layers size={14} /> Architecture Templates
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
            Start from a Template
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-xl">
            Pre-built system architectures ready to simulate. Click &quot;Use Template&quot; to create a new project.
          </p>
        </div>

        {templates.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <p>No templates available.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.map((tmpl) => (
              <Card
                key={tmpl.id}
                className="group bg-[#0a0a0a] border-white/5 hover:border-white/20 transition-all duration-300 rounded-2xl overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                        {tmpl.category}
                      </span>
                      <h3 className="text-lg font-bold text-slate-100 mt-2">{tmpl.name}</h3>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{tmpl.description}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">
                      {(tmpl.architecture as any)?.nodes?.length || 0} components •{' '}
                      {(tmpl.architecture as any)?.edges?.length || 0} connections
                    </span>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-white/5 bg-black/40 flex justify-end">
                  <Button
                    onClick={() => handleUseTemplate(tmpl)}
                    disabled={usingId === tmpl.id}
                    className="bg-white hover:bg-slate-200 text-black text-xs font-bold rounded-xl px-5 gap-2 transition-all"
                  >
                    {usingId === tmpl.id ? (
                      <><Loader2 size={14} className="animate-spin" /> Creating...</>
                    ) : (
                      <><Play size={14} /> Use Template</>
                    )}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}