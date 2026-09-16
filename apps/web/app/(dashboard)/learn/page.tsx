'use client';
import React, { useEffect, useState } from 'react';
import { Card } from '../../../components/ui/card';
import { 
  BookOpen, 
  Network, 
  Database, 
  Zap, 
  CheckCircle, 
  XCircle, 
  AlertOctagon, 
  ChevronDown, 
  ChevronUp,
  Sparkles 
} from 'lucide-react';
import { learningApi } from '../../../lib/api-services';
import { LearningTopic } from '../../../types/api';

export default function LearnPage() {
  const [topics, setTopics] = useState<LearningTopic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const list = await learningApi.list();
        setTopics(list);
      } catch (err) {
        console.error('Failed to load learning topics:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const getCategoryIcon = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'networking': return <Network className="w-5 h-5 text-blue-400" />;
      case 'storage': return <Database className="w-5 h-5 text-purple-400" />;
      case 'messaging': return <Zap className="w-5 h-5 text-amber-400" />;
      default: return <BookOpen className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-slate-950 text-slate-100">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-8 border-b border-slate-800 pb-6">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles size={12} /> System Design Theory
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Engineering Learning Hub</h1>
            <p className="text-slate-400 mt-1 text-sm">
              Deep dive into trade-offs, queuing theory, failure domains, and distributed systems invariants.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <div className="py-20 text-center text-slate-500">
            No learning topics available. Ensure the backend API is online.
          </div>
        ) : (
          <div className="space-y-4">
            {topics.map((t) => {
              const isExpanded = expandedId === t.id;
              return (
                <Card
                  key={t.id}
                  className="bg-slate-900/60 border-slate-800/80 hover:border-slate-700/80 transition-all overflow-hidden"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : t.id)}
                    className="p-6 cursor-pointer flex items-start justify-between gap-4 select-none"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center shrink-0 mt-0.5">
                        {getCategoryIcon(t.category)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/50">
                            {t.category}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-100 hover:text-blue-400 transition-colors">
                          {t.title}
                        </h3>
                        <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                          {t.description}
                        </p>
                      </div>
                    </div>

                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors shrink-0">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="px-6 pb-6 pt-2 border-t border-slate-800/60 space-y-6 text-xs text-slate-300 animate-in fade-in duration-200">
                      <div>
                        <h4 className="font-bold text-slate-200 text-sm mb-1.5">Overview & Mechanism</h4>
                        <p className="text-slate-400 leading-relaxed text-xs">
                          {t.content}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Advantages */}
                        {t.advantages && t.advantages.length > 0 && (
                          <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/30">
                            <h5 className="font-bold text-emerald-400 uppercase text-[10px] tracking-wider mb-2 flex items-center gap-1.5">
                              <CheckCircle size={12} /> Key Advantages
                            </h5>
                            <ul className="space-y-1.5 text-slate-300">
                              {t.advantages.map((adv, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-emerald-400 font-bold">•</span>
                                  <span>{adv}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Disadvantages */}
                        {t.disadvantages && t.disadvantages.length > 0 && (
                          <div className="p-4 rounded-xl bg-red-950/20 border border-red-800/30">
                            <h5 className="font-bold text-red-400 uppercase text-[10px] tracking-wider mb-2 flex items-center gap-1.5">
                              <XCircle size={12} /> Known Trade-offs & Limitations
                            </h5>
                            <ul className="space-y-1.5 text-slate-300">
                              {t.disadvantages.map((dis, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-red-400 font-bold">•</span>
                                  <span>{dis}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Failure Modes */}
                      {t.failureModes && t.failureModes.length > 0 && (
                        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-800/30">
                          <h5 className="font-bold text-amber-400 uppercase text-[10px] tracking-wider mb-2 flex items-center gap-1.5">
                            <AlertOctagon size={12} /> Failure Modes & Cascading Outages
                          </h5>
                          <ul className="space-y-1.5 text-slate-300">
                            {t.failureModes.map((fm, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-amber-400 font-bold">•</span>
                                <span>{fm}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}