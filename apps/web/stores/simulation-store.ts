import { create } from 'zustand';
import { Simulation, SimulationResult } from '../types/api';
import { apiGet, apiPost } from '../lib/api';

interface SimulationState {
  simulations: Simulation[];
  currentSimulation: Simulation | null;
  currentResults: SimulationResult | null;
  liveMetrics: any[];
  isRunning: boolean;
  comparisonIds: string[];
  fetchSimulations: (pid: string) => Promise<void>;
  startSimulation: (pid: string, cfg: any) => Promise<string>;
  fetchResults: (sid: string) => Promise<void>;
  cancelSimulation: (sid: string) => Promise<void>;
  addLiveMetric: (m: any) => void;
  clearLiveMetrics: () => void;
  setComparisonSimulations: (ids: string[]) => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  simulations: [],
  currentSimulation: null,
  currentResults: null,
  liveMetrics: [],
  isRunning: false,
  comparisonIds: [],
  fetchSimulations: async (pid) => {
    const sims = await apiGet<Simulation[]>(`/simulations/project/${pid}`);
    set({ simulations: sims });
  },
  startSimulation: async (pid, cfg) => {
    set({ isRunning: true });
    try {
      const sim = await apiPost<Simulation>('/simulations', { project_id: pid, name: `Sim ${new Date().toLocaleTimeString()}`, config: cfg });
      set({ currentSimulation: sim });
      return sim.id;
    } catch (e) {
      set({ isRunning: false });
      throw e;
    }
  },
  fetchResults: async (sid) => {
    const res = await apiGet<SimulationResult>(`/simulations/${sid}/results`);
    set({ currentResults: res });
  },
  cancelSimulation: async (sid) => {
    try {
      await apiPost(`/simulations/${sid}/cancel`, {});
      set({ isRunning: false });
    } catch (e) {
      console.error(e);
      set({ isRunning: false });
    }
  },
  addLiveMetric: (m) => set(s => ({ liveMetrics: [...s.liveMetrics, m] })),
  clearLiveMetrics: () => set({ liveMetrics: [] }),
  setComparisonSimulations: (ids) => set({ comparisonIds: ids })
}));
