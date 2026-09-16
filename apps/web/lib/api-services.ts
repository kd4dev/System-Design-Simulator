import { apiGet, apiPost, apiPut, apiDelete } from './api';
import { 
  Project, 
  ProjectList, 
  Simulation, 
  SimulationResult, 
  CostEstimate, 
  Template, 
  LearningTopic, 
  ValidationResult 
} from '../types/api';

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '') + '/api';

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

export const reportsApi = {
  downloadPdf: async (simId: string, filename?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}/reports/generate/${simId}`, {
      method: 'POST',
      headers,
    });
    if (!res.ok) {
      throw new Error(`Failed to generate report (status ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `architecture_report_${simId.slice(0, 8)}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
};

export const templatesApi = {
  list: () => apiGet<Template[]>('/templates'),
  getById: (id: string) => apiGet<Template>(`/templates/${id}`),
};

export const learningApi = {
  list: () => apiGet<LearningTopic[]>('/learning'),
  getById: (id: string) => apiGet<LearningTopic>(`/learning/${id}`),
};

export const importExportApi = {
  importArch: (data: string | Record<string, unknown>, format: 'json' | 'yaml' = 'json') =>
    apiPost<{ message: string; architecture: Record<string, any> }>('/import', { format, data }),
  exportArch: (projectId: string, format: 'json' | 'yaml' = 'json') =>
    apiPost<{ data: string; format: string; filename: string }>('/export', { project_id: projectId, format }),
};
