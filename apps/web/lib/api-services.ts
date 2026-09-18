import { apiGet, apiPost, apiPut, apiDelete } from './api';
import { 
  Project, 
  ProjectList, 
  Simulation, 
  SimulationResult, 
  CostEstimate, 
  Template, 
  ValidationResult 
} from '../types/api';

export const projectsApi = {
  list: () => apiGet<ProjectList[]>('/projects'),
  get: (id: string) => apiGet<Project>(`/projects/${id}`),
  create: (name: string, description?: string, architecture?: Record<string, any>) => 
    apiPost<Project>('/projects', { 
      name, 
      description: description || '', 
      architecture: architecture || { schemaVersion: '1.0', nodes: [], edges: [], settings: { trafficPattern: { type: 'constant', rate: 1000 }, duration: 60 } } 
    }),
  update: (id: string, data: { name?: string; description?: string; architecture?: Record<string, any>; settings?: Record<string, any> }) => 
    apiPut<Project>(`/projects/${id}`, data),
  delete: (id: string) => apiDelete<void>(`/projects/${id}`),
  validate: (id: string) => apiPost<ValidationResult>(`/projects/${id}/validate`, {}),
  simulate: (id: string, config: { trafficPattern?: string; duration?: number; rate?: number; seed?: number }) =>
    apiPost<{ simulation: SimulationResult; cost: CostEstimate }>(`/projects/${id}/simulate`, config),
};

export const simulationsApi = {
  start: (projectId: string, config: Record<string, any>, name?: string) => 
    apiPost<Simulation>('/simulations', { 
      project_id: projectId, 
      name: name || `Sim ${new Date().toLocaleTimeString()}`, 
      config 
    }),
  get: (id: string) => apiGet<Simulation>(`/simulations/${id}`),
  cancel: (id: string) => apiPost<Simulation>(`/simulations/${id}/cancel`, {}),
  getResults: (id: string) => apiGet<SimulationResult>(`/simulations/${id}/results`),
  listByProject: (projectId: string) => apiGet<Simulation[]>(`/simulations/project/${projectId}`),
};

export const costApi = {
  estimate: (architecture: Record<string, any>, provider: 'aws' | 'gcp' | 'azure' = 'aws') => 
    apiPost<CostEstimate>('/cost/estimate', { architecture, provider }),
  getProjectEstimates: (projectId: string) =>
    apiGet<CostEstimate[]>(`/cost/estimates/${projectId}`),
};

export const templatesApi = {
  list: () => apiGet<Template[]>('/templates'),
  getById: (id: string) => apiGet<Template>(`/templates/${id}`),
  use: (id: string, name?: string) =>
    apiPost<Project>(`/templates/${id}/use`, { name }),
};

export const importExportApi = {
  importArch: (data: string | Record<string, unknown>, format: 'json' | 'yaml' = 'json') =>
    apiPost<{ message: string; architecture: Record<string, any> }>('/import', { format, data }),
  exportArch: (projectId: string, format: 'json' | 'yaml' = 'json') =>
    apiPost<{ data: string; format: string; filename: string }>('/export', { project_id: projectId, format }),
};
