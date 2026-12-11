import Link from 'next/link';
import { Button } from '../components/ui/button';
import { 
  Network, 
  Zap, 
  BarChart3, 
  ArrowRight, 
  Layers, 
  Cpu, 
  Database,
  Timer,
  DollarSign,
  ShieldAlert,
  Server,
  Activity,
  Sliders,
  CheckCircle2
} from 'lucide-react';

export default function LandingPage() {
  const bentoFeatures = [
    {
      colSpan: 'md:col-span-2',
      badge: 'Visual Architecture Canvas',
      title: 'Drag, Wire, and Architect Distributed Topologies',
      desc: 'Build complex microservices, load balancers, token-bucket rate limiters, Redis caches, and database clusters directly in an interactive React Flow canvas with instant topology validation.',
      icon: <Network className="w-5 h-5 text-blue-500 dark:text-blue-400" />,
      preview: (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 font-mono text-[11px] space-y-2">
          <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/5 pb-2">
            <span>Topology Graph Status</span>
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
              <CheckCircle2 size={12} /> Valid Invariants
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center pt-1 text-[10px]">
            <div className="p-2 rounded bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 shadow-xs">
              <span className="text-slate-500 dark:text-zinc-500 block">Source</span>
              <strong className="text-slate-900 dark:text-white">Clients (3k RPS)</strong>
            </div>
            <div className="p-2 rounded bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 shadow-xs">
              <span className="text-slate-500 dark:text-zinc-500 block">Router</span>
              <strong className="text-slate-900 dark:text-white">Load Balancer</strong>
            </div>
            <div className="p-2 rounded bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 shadow-xs">
              <span className="text-slate-500 dark:text-zinc-500 block">Compute</span>
              <strong className="text-slate-900 dark:text-white">API (3 Replicas)</strong>
            </div>
            <div className="p-2 rounded bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 shadow-xs">
              <span className="text-slate-500 dark:text-zinc-500 block">Storage</span>
              <strong className="text-slate-900 dark:text-white">Postgres + Redis</strong>
            </div>
          </div>
        </div>
      )
    },
    {
      colSpan: 'md:col-span-1',
      badge: 'Analytical Math Engine',
      title: 'M/M/c Queuing & Little’s Law',
      desc: 'Solves queuing theory equations across arrival distributions (constant, spike, ramp) to predict waiting times and queue saturation without running expensive real-world infrastructure.',
      icon: <Zap className="w-5 h-5 text-amber-500 dark:text-amber-400" />,
      preview: (
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 font-mono text-[11px] text-slate-700 dark:text-zinc-300">
          <div className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase tracking-wider mb-1">Queueing Model</div>
          <div className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">L = λW &amp; Erlang-C</div>
          <div className="text-[10px] text-slate-600 dark:text-zinc-400">Calculates deterministic &amp; stochastic latency degradation under heavy load.</div>
        </div>
      )
    },
    {
      colSpan: 'md:col-span-1',
      badge: 'Interactive Timeline Player',
      title: 'Step-by-Step Clock & Telemetry',
      desc: 'Watch your system perform second-by-second. Playback at 1x, 2x, 5x speed, step in 5s increments, or scrub directly to observe traffic spikes and recovery behavior.',
      icon: <Timer className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />,
      preview: (
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 mb-2">
            <span className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold">
              <Timer size={13} className="text-emerald-500 dark:text-emerald-400" /> 00:15.0 / 01:00.0
            </span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20">
              Live Playback
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div className="w-1/4 h-full bg-emerald-500 dark:bg-emerald-400 rounded-full" />
          </div>
        </div>
      )
    },
    {
      colSpan: 'md:col-span-1',
      badge: 'Bottleneck Detection',
      title: 'Algorithmic Saturation Analysis',
      desc: 'Automatically pinpoints high CPU/IOPS saturation, memory pressure, and queue backlogs with actionable mitigation advice (add replicas, add cache, or rate-limit).',
      icon: <ShieldAlert className="w-5 h-5 text-rose-500 dark:text-rose-400" />,
      preview: (
        <div className="mt-4 p-3.5 rounded-xl bg-rose-500/5 border border-rose-500/20 text-xs">
          <div className="font-semibold text-rose-600 dark:text-rose-300">Database Saturation: 94%</div>
          <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1">Suggested Fix: Introduce a Redis caching layer or increase replica capacity.</p>
        </div>
      )
    },
    {
      colSpan: 'md:col-span-1',
      badge: 'Cloud Cost Projections',
      title: 'Instant AWS Cost Calculator',
      desc: 'Detailed monthly and annual cost estimates generated from compute instances, database specs, IOPS, cache RAM, and object storage line items.',
      icon: <DollarSign className="w-5 h-5 text-purple-500 dark:text-purple-400" />,
      preview: (
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 font-mono text-xs flex items-center justify-between">
          <span className="text-slate-600 dark:text-zinc-400">Projected Monthly:</span>
          <span className="font-extrabold text-slate-900 dark:text-white text-sm">$184.50 / mo</span>
        </div>
      )
    },
  ];

  return (
    <div className="flex-1 flex flex-col w-full min-h-screen bg-slate-50 dark:bg-[#090a0f] text-slate-900 dark:text-slate-100 overflow-x-hidden relative selection:bg-blue-600/30 transition-colors">
      
      {/* Engineering dot matrix background */}
      <div className="absolute inset-0 bg-dot-subtle pointer-events-none opacity-40" />

      {/* Hero Section */}
      <section className="relative z-10 flex flex-col items-center justify-center pt-24 pb-16 px-6 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 mb-6 px-3.5 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] text-xs font-mono text-slate-700 dark:text-zinc-300 backdrop-blur-md shadow-xs">
          <span className="w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400" />
          <span>System Design Simulator 2.0</span>
          <span className="text-slate-400 dark:text-zinc-600">/</span>
          <span className="text-slate-500 dark:text-zinc-400">Capacity Engineering</span>
        </div>
        
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold mb-6 tracking-tight text-slate-900 dark:text-white max-w-4xl leading-[1.12]">
          Design, Simulate &amp; Stress-Test <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-slate-700 to-slate-800 dark:from-zinc-100 dark:via-zinc-300 dark:to-zinc-400">
            Distributed Systems
          </span>
        </h1>
        
        <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 mb-8 max-w-2xl leading-relaxed">
          The interactive architecture sandbox for engineers and students. Drag and drop components, simulate traffic spikes with discrete queuing theory, and discover bottlenecks before writing production code.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3.5 items-center">
          <Link href="/projects">
            <Button size="lg" className="h-11 px-7 text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 rounded-lg shadow-sm transition-all duration-200">
              Open Workspace <ArrowRight size={14} className="ml-1.5" />
            </Button>
          </Link>
          <Link href="/templates">
            <Button size="lg" variant="ghost" className="h-11 px-6 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 border border-slate-300 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.06] dark:border-white/10 rounded-lg">
              Explore Templates
            </Button>
          </Link>
        </div>
      </section>

      {/* Bento Grid Section */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24 w-full">
        <div className="mb-10 text-left">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Engineered for Systems Thinking
          </h2>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
            Explore architectural trade-offs between throughput, latency, replication, and financial cost.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bentoFeatures.map((feat, i) => (
            <div
              key={i}
              className={`p-6 rounded-2xl bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/[0.15] transition-all flex flex-col justify-between shadow-xs ${feat.colSpan}`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-500 bg-slate-100 dark:bg-white/[0.04] px-2 py-0.5 rounded border border-slate-200 dark:border-white/5">
                    {feat.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 tracking-tight">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
              {feat.preview}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
