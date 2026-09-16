import Link from 'next/link';
import { Button } from '../components/ui/button';
import { 
  Network, 
  Zap, 
  CloudLightning, 
  LineChart, 
  Shield, 
  Activity, 
  ArrowRight, 
  Layers, 
  Cpu, 
  Sparkles,
  GitCompare,
  Database
} from 'lucide-react';

export default function LandingPage() {
  const features = [
    { 
      title: 'Interactive Visual Canvas', 
      desc: 'Drag and connect compute, storage, load balancers, and caches with real-time topology validation.', 
      icon: <Network className="w-5 h-5 text-blue-400" />,
      tag: 'Editor'
    },
    { 
      title: 'Mathematical Traffic Engine', 
      desc: 'Simulate constant, spike, and ramp traffic patterns with queueing theory and latency distributions.', 
      icon: <Zap className="w-5 h-5 text-amber-400" />,
      tag: 'Simulation'
    },
    { 
      title: 'Observability & Bottlenecks', 
      desc: 'Automatic bottleneck detection with algorithmic mitigation recommendations, P95/P99 latency, and throughput graphs.', 
      icon: <Activity className="w-5 h-5 text-emerald-400" />,
      tag: 'Telemetry'
    },
    { 
      title: 'Cloud Cost Estimator', 
      desc: 'Instant line-item monthly and yearly cost breakdown across AWS, GCP, and Azure cloud providers.', 
      icon: <CloudLightning className="w-5 h-5 text-purple-400" />,
      tag: 'FinOps'
    },
    { 
      title: 'Production Blueprints', 
      desc: 'One-click starter templates inspired by Netflix, Uber, WhatsApp, and large-scale distributed architectures.', 
      icon: <Layers className="w-5 h-5 text-rose-400" />,
      tag: 'Templates'
    },
    { 
      title: 'Scenario Comparison', 
      desc: 'Side-by-side run comparisons to measure architectural regressions, throughput gains, and latency trade-offs.', 
      icon: <GitCompare className="w-5 h-5 text-sky-400" />,
      tag: 'Analysis'
    },
  ];

  return (
    <div className="flex-1 flex flex-col w-full min-h-screen bg-[#050505] text-slate-200 overflow-hidden relative selection:bg-blue-500/30">
      
      {/* Background ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] opacity-25 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600 via-indigo-600 to-transparent blur-[140px] rounded-full mix-blend-screen" />
      </div>

      {/* Grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }}
      />

      {/* Hero Section */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-28 pb-16 px-6 text-center">
        <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs font-medium text-slate-300 backdrop-blur-md shadow-inner">
          <Sparkles size={13} className="text-blue-400" />
          <span>System Design Simulator v2.0</span>
          <span className="text-white/20">•</span>
          <span className="text-blue-400 font-semibold">Production Ready</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold mb-8 tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 max-w-4xl leading-[1.1]">
          Design, Simulate & Stress-Test <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
            Distributed Systems
          </span>
        </h1>
        
        <p className="text-base md:text-lg text-slate-400 mb-10 max-w-2xl leading-relaxed">
          The interactive architecture playground for engineers. Drag-and-drop components, simulate traffic spikes with queueing theory mathematics, and identify bottlenecks before deploying code.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3.5 items-center">
          <Link href="/projects">
            <Button size="lg" className="h-12 px-8 text-sm font-bold bg-white text-black hover:bg-slate-200 shadow-[0_0_30px_rgba(255,255,255,0.2)] rounded-full transition-all duration-300 hover:scale-105">
              Open Workspace <ArrowRight size={15} className="ml-1.5" />
            </Button>
          </Link>
          <Link href="/templates">
            <Button variant="ghost" size="lg" className="h-12 px-7 text-sm font-semibold border border-white/10 hover:bg-white/5 text-slate-300 hover:text-white rounded-full transition-colors">
              Explore Templates
            </Button>
          </Link>
        </div>

        {/* Technical Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-16 max-w-3xl w-full pt-10 border-t border-white/5 text-center">
          <div>
            <div className="text-2xl font-extrabold text-white font-mono">19+</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold tracking-wider mt-0.5">Component Types</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-blue-400 font-mono">100k+</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold tracking-wider mt-0.5">Req/s Simulated</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono">3 Providers</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold tracking-wider mt-0.5">AWS, GCP, Azure</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-purple-400 font-mono">Real-time</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold tracking-wider mt-0.5">Bottleneck Radar</div>
          </div>
        </div>
      </div>

      {/* Feature Bento Grid */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 pb-28">
        <div className="text-center mb-14">
          <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Capabilities</div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Built for Modern Software Architects
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto mt-2">
            Every component models real-world throughput limits, memory buffers, thread pools, and failure cascades.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, idx) => (
            <div 
              key={idx} 
              className="group p-6 rounded-2xl border border-white/5 bg-[#0a0a0a] hover:border-white/20 transition-all duration-300 hover:-translate-y-1 relative overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/0 rounded-full blur-xl group-hover:bg-blue-500/5 transition-colors pointer-events-none" />
              
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center group-hover:scale-105 transition-transform shadow-inner">
                    {feature.icon}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/5">
                    {feature.tag}
                  </span>
                </div>
                <h3 className="font-bold text-base text-white mb-1.5 tracking-tight group-hover:text-blue-400 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  {feature.desc}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/5 flex items-center text-[11px] font-semibold text-slate-500 group-hover:text-slate-300 transition-colors">
                <span>Explore component</span>
                <ArrowRight size={11} className="ml-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
