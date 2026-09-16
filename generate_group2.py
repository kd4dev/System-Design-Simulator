import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "lib/utils.ts": """import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}""",
    "lib/api.ts": """import { ApiError } from '../types/api';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw { message: errorBody.message || 'API Request failed', code: response.status.toString() } as ApiError;
  }
  if (response.status === 204) return {} as T;
  return response.json();
}

export const apiGet = <T>(path: string) => apiFetch<T>(path, { method: 'GET' });
export const apiPost = <T>(path: string, data: any) => apiFetch<T>(path, { method: 'POST', body: JSON.stringify(data) });
export const apiPut = <T>(path: string, data: any) => apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(data) });
export const apiDelete = <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' });
""",
    "lib/ws.ts": """export function createSimulationSocket(simulationId: string, token: string | null) {
  let ws: WebSocket;
  let reconnectTimeout: ReturnType<typeof setTimeout>;
  let backoff = 1000;
  let closed = false;

  const connect = (callbacks: { onMessage: (msg: any) => void; onClose: () => void; onError: (err: any) => void }) => {
    const wsUrl = (process.env.NEXT_PUBLIC_API_URL || 'ws://localhost:4000').replace(/^http/, 'ws');
    ws = new WebSocket(`${wsUrl}/simulations/${simulationId}/ws${token ? `?token=${token}` : ''}`);
    ws.onmessage = (e) => callbacks.onMessage(JSON.parse(e.data));
    ws.onerror = callbacks.onError;
    ws.onclose = () => {
      callbacks.onClose();
      if (!closed) {
        reconnectTimeout = setTimeout(() => connect(callbacks), backoff);
        backoff = Math.min(backoff * 2, 30000);
      }
    };
  };

  return {
    connect,
    close: () => {
      closed = true;
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    }
  };
}""",
    "features/architecture/component-registry.ts": """import { ComponentDefinition, ComponentType, ComponentCategory } from '../../types/editor';

export const COMPONENT_DEFINITIONS: Record<ComponentType, ComponentDefinition> = {
  'client': { type: 'client', label: 'Client', category: 'traffic', icon: 'User', description: 'Traffic source', defaultConfig: { type: 'browser' }, handles: [], color: '#3b82f6' },
  'api-gateway': { type: 'api-gateway', label: 'API Gateway', category: 'traffic', icon: 'Network', description: 'Entry point for APIs', defaultConfig: { rateLimitPerSecond: 10000, authEnabled: true, loggingEnabled: true, timeout: 30000 }, handles: [], color: '#3b82f6' },
  'load-balancer': { type: 'load-balancer', label: 'Load Balancer', category: 'traffic', icon: 'SplitSquareHorizontal', description: 'Distributes traffic', defaultConfig: { algorithm: 'round-robin', maxConnections: 50000, healthCheckInterval: 30 }, handles: [], color: '#3b82f6' },
  'reverse-proxy': { type: 'reverse-proxy', label: 'Reverse Proxy', category: 'traffic', icon: 'ArrowLeftRight', description: 'Proxy server', defaultConfig: {}, handles: [], color: '#3b82f6' },
  'cdn': { type: 'cdn', label: 'CDN', category: 'traffic', icon: 'Globe', description: 'Content Delivery Network', defaultConfig: { cacheHitRate: 0.90, edgeLocations: 50, ttl: 3600 }, handles: [], color: '#3b82f6' },
  'server': { type: 'server', label: 'Server', category: 'compute', icon: 'Server', description: 'Compute server', defaultConfig: { instances: 1, cpuPerInstance: 2, memory: 4096 }, handles: [], color: '#10b981' },
  'microservice': { type: 'microservice', label: 'Microservice', category: 'compute', icon: 'Box', description: 'Independent service', defaultConfig: { instances: 1, cpuPerInstance: 2, memory: 4096, requestsPerSecCapacity: 5000, avgProcessingTime: 20, failureRate: 0.001, autoscaling: false }, handles: [], color: '#10b981' },
  'worker': { type: 'worker', label: 'Worker', category: 'compute', icon: 'Cpu', description: 'Background worker', defaultConfig: {}, handles: [], color: '#10b981' },
  'container': { type: 'container', label: 'Container', category: 'compute', icon: 'Package', description: 'Docker container', defaultConfig: {}, handles: [], color: '#10b981' },
  'postgresql': { type: 'postgresql', label: 'PostgreSQL', category: 'storage', icon: 'Database', description: 'Relational DB', defaultConfig: { readCapacity: 10000, writeCapacity: 5000, connectionLimit: 100, baseLatency: 5, replication: false }, handles: [], color: '#8b5cf6' },
  'mysql': { type: 'mysql', label: 'MySQL', category: 'storage', icon: 'Database', description: 'Relational DB', defaultConfig: {}, handles: [], color: '#8b5cf6' },
  'mongodb': { type: 'mongodb', label: 'MongoDB', category: 'storage', icon: 'Database', description: 'NoSQL DB', defaultConfig: {}, handles: [], color: '#8b5cf6' },
  'object-storage': { type: 'object-storage', label: 'Object Storage', category: 'storage', icon: 'HardDrive', description: 'S3/Blob storage', defaultConfig: {}, handles: [], color: '#8b5cf6' },
  'redis': { type: 'redis', label: 'Redis', category: 'performance', icon: 'Zap', description: 'In-memory cache', defaultConfig: { memory: 4096, hitRate: 0.85, readCapacity: 50000, writeCapacity: 25000, latency: 1 }, handles: [], color: '#ef4444' },
  'kafka': { type: 'kafka', label: 'Kafka', category: 'other', icon: 'Repeat', description: 'Event streaming', defaultConfig: { partitions: 12, producerRate: 50000, consumerRate: 50000, retention: 168, processingLatency: 2 }, handles: [], color: '#f59e0b' },
  'message-queue': { type: 'message-queue', label: 'Message Queue', category: 'other', icon: 'List', description: 'RabbitMQ/SQS', defaultConfig: {}, handles: [], color: '#f59e0b' },
  'external-api': { type: 'external-api', label: 'External API', category: 'other', icon: 'Cloud', description: '3rd party API', defaultConfig: {}, handles: [], color: '#64748b' },
  'cache': { type: 'cache', label: 'Cache', category: 'performance', icon: 'Zap', description: 'Generic cache', defaultConfig: {}, handles: [], color: '#ef4444' },
  'rate-limiter': { type: 'rate-limiter', label: 'Rate Limiter', category: 'performance', icon: 'Shield', description: 'API Rate limiter', defaultConfig: {}, handles: [], color: '#ef4444' },
};

export const getComponentsByCategory = () => {
  const grouped: Record<string, ComponentDefinition[]> = {};
  Object.values(COMPONENT_DEFINITIONS).forEach(def => {
    if (!grouped[def.category]) grouped[def.category] = [];
    grouped[def.category].push(def);
  });
  return grouped;
};

export const getDefaultConfig = (type: ComponentType) => {
  return COMPONENT_DEFINITIONS[type]?.defaultConfig || {};
};
""",
    "features/architecture/import-export.ts": """import { ArchitectureDefinition } from '../../types/architecture';
import yaml from 'js-yaml';

export const exportArchitecture = (arch: ArchitectureDefinition, format: 'json' | 'yaml') => {
  const content = format === 'json' ? JSON.stringify(arch, null, 2) : yaml.dump(arch);
  const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/yaml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `architecture.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importArchitecture = async (file: File): Promise<ArchitectureDefinition> => {
  const text = await file.text();
  const data = file.name.endsWith('.yaml') || file.name.endsWith('.yml') ? yaml.load(text) : JSON.parse(text);
  // Basic validation could go here
  return data as ArchitectureDefinition;
};
""",
    "stores/auth-store.ts": """import { create } from 'zustand';
import { User } from '../types/api';
import { apiPost, apiGet } from '../lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (e: string, p: string) => Promise<void>;
  register: (e: string, u: string, p: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null,
  isLoading: false,
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { token, user } = await apiPost<{token: string, user: User}>('/auth/login', { email, password });
      localStorage.setItem('auth_token', token);
      set({ token, user, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  register: async (email, username, password) => {
    set({ isLoading: true });
    try {
      const { token, user } = await apiPost<{token: string, user: User}>('/auth/register', { email, username, password });
      localStorage.setItem('auth_token', token);
      set({ token, user, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  logout: () => {
    localStorage.removeItem('auth_token');
    set({ user: null, token: null });
  },
  loadUser: async () => {
    const token = get().token;
    if (!token) return;
    set({ isLoading: true });
    try {
      const user = await apiGet<User>('/auth/me');
      set({ user, isLoading: false });
    } catch {
      localStorage.removeItem('auth_token');
      set({ token: null, user: null, isLoading: false });
    }
  }
}));
""",
    "stores/project-store.ts": """import { create } from 'zustand';
import { Project } from '../types/api';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  fetchProjects: () => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (name: string, desc: string) => Promise<void>;
  updateProject: (id: string, data: any) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  setCurrentProject: (p: Project | null) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  fetchProjects: async () => { set({ isLoading: true }); set({ projects: [], isLoading: false }); },
  fetchProject: async (id) => { set({ isLoading: true }); set({ isLoading: false }); },
  createProject: async (name, desc) => { set({ isLoading: true }); set({ isLoading: false }); },
  updateProject: async (id, data) => { set({ isLoading: true }); set({ isLoading: false }); },
  deleteProject: async (id) => { set({ isLoading: true }); set({ isLoading: false }); },
  setCurrentProject: (p) => set({ currentProject: p }),
}));
""",
    "stores/editor-store.ts": """import { create } from 'zustand';
import { EditorCommand } from '../types/editor';

interface EditorState {
  isDirty: boolean;
  lastSaved: Date | null;
  selectedNodeId: string | null;
  undoStack: EditorCommand[];
  redoStack: EditorCommand[];
  setDirty: () => void;
  markSaved: () => void;
  selectNode: (id: string | null) => void;
  pushCommand: (cmd: EditorCommand) => void;
  undo: () => void;
  redo: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  isDirty: false,
  lastSaved: null,
  selectedNodeId: null,
  undoStack: [],
  redoStack: [],
  setDirty: () => set({ isDirty: true }),
  markSaved: () => set({ isDirty: false, lastSaved: new Date() }),
  selectNode: (id) => set({ selectedNodeId: id }),
  pushCommand: (cmd) => set(state => ({ undoStack: [...state.undoStack, cmd], redoStack: [], isDirty: true })),
  undo: () => {
    const { undoStack, redoStack } = get();
    if (!undoStack.length) return;
    const cmd = undoStack[undoStack.length - 1];
    set({ undoStack: undoStack.slice(0, -1), redoStack: [...redoStack, cmd], isDirty: true });
  },
  redo: () => {
    const { undoStack, redoStack } = get();
    if (!redoStack.length) return;
    const cmd = redoStack[redoStack.length - 1];
    set({ redoStack: redoStack.slice(0, -1), undoStack: [...undoStack, cmd], isDirty: true });
  }
}));
""",
    "stores/simulation-store.ts": """import { create } from 'zustand';
import { Simulation, SimulationResult } from '../types/api';

interface SimulationState {
  simulations: Simulation[];
  currentSimulation: Simulation | null;
  currentResults: SimulationResult | null;
  liveMetrics: any[];
  isRunning: boolean;
  comparisonIds: string[];
  fetchSimulations: (pid: string) => Promise<void>;
  startSimulation: (pid: string, cfg: any) => Promise<void>;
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
  fetchSimulations: async () => {},
  startSimulation: async () => set({ isRunning: true }),
  fetchResults: async () => {},
  cancelSimulation: async () => set({ isRunning: false }),
  addLiveMetric: (m) => set(s => ({ liveMetrics: [...s.liveMetrics, m] })),
  clearLiveMetrics: () => set({ liveMetrics: [] }),
  setComparisonSimulations: (ids) => set({ comparisonIds: ids })
}));
""",
    "stores/theme-store.ts": """import { create } from 'zustand';

interface ThemeState {
  theme: 'light' | 'dark' | 'system';
  setTheme: (t: 'light' | 'dark' | 'system') => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'dark',
  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', theme);
      if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }
}));
"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 2 created.")
