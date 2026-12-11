'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { templatesApi } from '../../../lib/api-services';
import { Template } from '../../../types/api';
import { COMPONENT_DEFINITIONS } from '../../../features/architecture/component-registry';
import { ComponentType } from '../../../types/editor';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { toast } from '../../../stores/toast-store';
import { Layers, Play, Loader2 } from 'lucide-react';

function TemplateMiniPreview({ architecture }: { architecture: Record<string, any> }) {
  const nodes: any[] = Array.isArray(architecture?.nodes) ? architecture.nodes : [];
  const edges: any[] = Array.isArray(architecture?.edges) ? architecture.edges : [];
  if (nodes.length === 0) return null;

  const xs = nodes.map((n) => n.position?.x ?? 0);
  const ys = nodes.map((n) => n.position?.y ?? 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs, minX + 100);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys, minY + 100);
  const padX = 80;
  const padY = 60;
  const viewBox = `${minX - padX} ${minY - padY} ${Math.max(200, maxX - minX + padX * 2)} ${Math.max(140, maxY - minY + padY * 2)}`;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="mt-4 h-32 w-full rounded-xl bg-slate-50 dark:bg-[#090b10] border border-slate-200/80 dark:border-[#1e2330] overflow-hidden relative">
      <div className="absolute inset-0 bg-dot-subtle opacity-40 pointer-events-none" />
      <svg viewBox={viewBox} className="w-full h-full relative z-10" preserveAspectRatio="xMidYMid meet">
        {edges.map((e, i) => {
          const src = nodeMap.get(e.source);
          const tgt = nodeMap.get(e.target);
          if (!src || !tgt) return null;
          return (
            <line
              key={e.id || i}
              x1={(src.position?.x ?? 0) + 40}
              y1={(src.position?.y ?? 0) + 18}
              x2={(tgt.position?.x ?? 0) + 40}
              y2={(tgt.position?.y ?? 0) + 18}
              stroke="#64748b"
              strokeWidth="3"
              strokeOpacity="0.45"
            />
          );
        })}
        {nodes.map((n) => {
          const type = (n.type || n.data?.componentType || 'server') as ComponentType;
          const color = COMPONENT_DEFINITIONS[type]?.color || '#3b82f6';
          const x = n.position?.x ?? 0;
          const y = n.position?.y ?? 0;
          return (
            <g key={n.id} transform={`translate(${x}, ${y})`}>
              <rect
                width="82"
                height="36"
                rx="8"
                fill="currentColor"
                className="text-white dark:text-[#141824]"
                stroke={color}
                strokeWidth="3"
              />
              <text
                x="41"
                y="22"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="currentColor"
                className="text-slate-700 dark:text-slate-200"
              >
                {String(n.label || n.data?.label || type).slice(0, 11)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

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
      <div className="flex items-center justify-center h-full bg-slate-50 dark:bg-[#090a0f] text-slate-500 dark:text-zinc-400">
        <div className="w-5 h-5 border-2 border-slate-400 dark:border-zinc-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-slate-50 dark:bg-[#090a0f] text-slate-900 dark:text-zinc-100 relative transition-colors">
      <div className="absolute inset-0 bg-dot-subtle pointer-events-none opacity-30" />

      <div className="max-w-5xl mx-auto relative z-10">
        <div className="mb-8 border-b border-slate-200 dark:border-[#1e2330] pb-6">
          <div className="flex items-center gap-2 text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider mb-1.5">
            <Layers size={13} className="text-blue-500 dark:text-blue-400" />
            <span>Architecture Blueprint Catalog</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Pre-Built Templates
          </h1>
          <p className="text-slate-600 dark:text-zinc-400 mt-1.5 text-xs max-w-xl leading-relaxed">
            Industry-standard distributed topologies ready to simulate and stress test. Click &quot;Use Template&quot; to clone into your workspace.
          </p>
        </div>

        {templates.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-[#11131a]/50 rounded-xl border border-slate-200 dark:border-[#1e2330] text-slate-500 dark:text-zinc-400">
            <p className="text-xs">No templates available.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tmpl) => (
              <Card
                key={tmpl.id}
                className="group bg-white dark:bg-[#11131a] border-slate-200 dark:border-[#1e2330] hover:border-slate-300 dark:hover:border-zinc-700/80 transition-all duration-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/60 px-2 py-0.5 rounded">
                        {tmpl.category}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mt-2.5">{tmpl.name}</h3>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">{tmpl.description}</p>
                    </div>
                  </div>

                  <TemplateMiniPreview architecture={tmpl.architecture} />

                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-500">
                      {(tmpl.architecture as any)?.nodes?.length || 0} nodes •{' '}
                      {(tmpl.architecture as any)?.edges?.length || 0} connections
                    </span>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-slate-100 dark:border-[#1e2330] bg-slate-50/70 dark:bg-[#0c0e14]/60 flex justify-end">
                  <Button
                    onClick={() => handleUseTemplate(tmpl)}
                    disabled={usingId === tmpl.id}
                    className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 dark:text-black text-xs font-semibold rounded-lg px-4 h-8 gap-1.5 transition-colors"
                  >
                    {usingId === tmpl.id ? (
                      <><Loader2 size={13} className="animate-spin" /> Creating...</>
                    ) : (
                      <><Play size={11} fill="currentColor" /> Use Template</>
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
