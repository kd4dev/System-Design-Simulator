import { create } from 'zustand';
import { Project } from '../types/api';

import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  fetchProjects: () => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (name: string, desc: string) => Promise<string>;
  updateProject: (id: string, data: any) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  validateProject: (id: string) => Promise<{ valid: boolean; errors: any[]; warnings: any[] }>;
  setCurrentProject: (p: Project | null) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  fetchProjects: async () => { 
    set({ isLoading: true }); 
    try {
      const projects = await apiGet<Project[]>('/projects');
      set({ projects, isLoading: false }); 
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  fetchProject: async (id) => { 
    set({ isLoading: true }); 
    try {
      const project = await apiGet<Project>(`/projects/${id}`);
      set({ currentProject: project, isLoading: false }); 
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  createProject: async (name, desc) => { 
    set({ isLoading: true }); 
    try {
      const project = await apiPost<Project>('/projects', { name, description: desc, architecture: { nodes: [], edges: [], settings: {} } });
      set({ projects: [...get().projects, project], isLoading: false }); 
      return project.id;
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  updateProject: async (id, data) => { 
    set({ isLoading: true }); 
    try {
      const project = await apiPut<Project>(`/projects/${id}`, data);
      set({ currentProject: project, projects: get().projects.map(p => p.id === id ? project : p), isLoading: false }); 
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  deleteProject: async (id) => { 
    set({ isLoading: true }); 
    try {
      await apiDelete(`/projects/${id}`);
      set({ projects: get().projects.filter(p => p.id !== id), currentProject: get().currentProject?.id === id ? null : get().currentProject, isLoading: false }); 
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  validateProject: async (id) => {
    return await apiPost<{ valid: boolean; errors: any[]; warnings: any[] }>(`/projects/${id}/validate`, {});
  },
  setCurrentProject: (p) => set({ currentProject: p }),
}));
