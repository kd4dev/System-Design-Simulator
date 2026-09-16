'use client';
import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useProjectStore } from '../../../../stores/project-store';
import { simulationsApi } from '../../../../lib/api-services';
import { Simulation, SimulationResult } from '../../../../types/api';
import { ScenarioComparison, SimulationWithResult } from '../../../../components/simulation/scenario-comparison';
import { Card } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { 
  GitCompare, 
  FolderKanban, 
  CheckSquare, 
  Square, 
  ArrowLeft, 
  RefreshCw,
  Clock,
  CheckCircle2,
  XOctagon
} from 'lucide-react';
import Link from 'next/link';

function ComparePageContent() {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get('projectId');

  const { projects, fetchProjects, isLoading: isProjectsLoading } = useProjectStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || '');
  const [projectSimulations, setProjectSimulations] = useState<Simulation[]>([]);
  const [selectedSimulationIds, setSelectedSimulationIds] = useState<string[]>([]);
  const [scenariosData, setScenariosData] = useState<SimulationWithResult[]>([]);
  const [isLoadingSims, setIsLoadingSims] = useState(false);
  const [isLoadingResults, setIsLoadingResults] = useState(false);

  // Fetch all projects on mount
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Set default project if none specified
  useEffect(() => {
    if (!selectedProjectId && projects.length > 0) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  // Fetch simulations whenever selected project changes
  useEffect(() => {
    if (!selectedProjectId) return;

    let isMounted = true;
    setIsLoadingSims(true);

    simulationsApi.listByProject(selectedProjectId)
      .then((sims) => {
        if (!isMounted) return;
        setProjectSimulations(sims);
        // Pre-select first 2-3 completed simulations by default
        const completed = sims.filter((s) => s.status === 'completed');
        const defaultSelected = (completed.length >= 2 ? completed : sims).slice(0, 3).map((s) => s.id);
        setSelectedSimulationIds(defaultSelected);
      })
      .catch((err) => {
        console.error('Failed to load project simulations:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingSims(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedProjectId]);

  // Fetch simulation results for selected IDs
  useEffect(() => {
    if (selectedSimulationIds.length === 0) {
      setScenariosData([]);
      return;
    }

    let isMounted = true;
    setIsLoadingResults(true);

    const loadScenarios = async () => {
      const results: SimulationWithResult[] = await Promise.all(
        selectedSimulationIds.map(async (simId) => {
          const sim = projectSimulations.find((s) => s.id === simId);
          if (!sim) {
            return {
              simulation: { id: simId, project_id: selectedProjectId, name: 'Unknown', status: 'completed', created_at: '' },
              result: null,
            };
          }

          if (sim.status !== 'completed') {
            return { simulation: sim, result: null };
          }

          try {
            const res = await simulationsApi.getResults(simId);
            return { simulation: sim, result: res };
          } catch (err) {
            console.error(`Failed to fetch results for sim ${simId}:`, err);
            return { simulation: sim, result: null };
          }
        })
      );

      if (isMounted) {
        setScenariosData(results);
        setIsLoadingResults(false);
      }
    };

    loadScenarios();

    return () => {
      isMounted = false;
    };
  }, [selectedSimulationIds, projectSimulations, selectedProjectId]);

  const toggleSimulationSelection = (id: string) => {
    setSelectedSimulationIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 4) {
          alert('You can compare up to 4 simulation runs simultaneously.');
          return prev;
        }
        return [...prev, id];
      }
    });
  };

  const handleRemoveScenario = (id: string) => {
    setSelectedSimulationIds((prev) => prev.filter((item) => item !== id));
  };

  return (
    <div className="p-8 w-full h-full overflow-y-auto bg-slate-950 text-slate-100">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div>
          <Link
            href={selectedProjectId ? `/editor/${selectedProjectId}` : '/projects'}
            className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-blue-400 mb-4 transition-colors gap-1.5"
          >
            <ArrowLeft size={14} /> Back to Architecture Editor
          </Link>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
                <GitCompare className="text-blue-500" size={28} />
                Scenario Comparison
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Evaluate trade-offs, bottleneck migrations, and throughput scaling side-by-side across test runs.
              </p>
            </div>

            {/* Project Selector */}
            {projects.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-medium">Workspace:</label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-blue-500 font-medium"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Simulation Selector Bar */}
        <Card className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Select Runs to Compare ({selectedSimulationIds.length} / 4)
            </span>
            {selectedSimulationIds.length > 0 && (
              <button
                onClick={() => setSelectedSimulationIds([])}
                className="text-xs text-slate-500 hover:text-slate-300"
              >
                Clear all
              </button>
            )}
          </div>

          {isLoadingSims ? (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-3">
              <RefreshCw size={14} className="animate-spin" /> Loading project simulations...
            </div>
          ) : projectSimulations.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500">
              No simulations recorded for this architecture workspace yet. Run simulations from the Editor to compare results.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {projectSimulations.map((sim) => {
                const isSelected = selectedSimulationIds.includes(sim.id);
                return (
                  <button
                    key={sim.id}
                    onClick={() => toggleSimulationSelection(sim.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-blue-950/40 border-blue-500/60 text-slate-100 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="mt-0.5 text-blue-400">
                      {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-xs truncate text-slate-200">{sim.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="capitalize">{sim.config?.trafficType || 'constant'}</span>
                        <span>•</span>
                        <span>{sim.config?.rate || 1000} rps</span>
                        <span>•</span>
                        <span className={sim.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'}>
                          {sim.status}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Comparison Section */}
        {isLoadingResults ? (
          <div className="p-16 text-center bg-slate-900/40 rounded-xl border border-slate-800">
            <RefreshCw size={24} className="animate-spin text-blue-400 mx-auto mb-3" />
            <p className="text-xs text-slate-400">Aggregating comparative telemetry datasets...</p>
          </div>
        ) : (
          <ScenarioComparison
            scenarios={scenariosData}
            onRemoveScenario={handleRemoveScenario}
          />
        )}
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={
      <div className="p-8 w-full h-full bg-slate-950 text-slate-400 flex items-center justify-center">
        <RefreshCw size={20} className="animate-spin mr-2" /> Loading comparison view...
      </div>
    }>
      <ComparePageContent />
    </Suspense>
  );
}