export interface User {
  id: string;
  username: string;
  email: string;
  is_active?: boolean;
  created_at?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string | null;
  architecture: Record<string, any>;
  settings?: Record<string, any>;
  created_at: string;
  updated_at: string;
  lastModified?: string;
}

export interface ProjectList {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Simulation {
  id: string;
  project_id: string;
  name: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  config?: Record<string, any>;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface MetricSnapshot {
  timestamp: number;
  throughput: number;
  avg_latency: number;
  error_rate: number;
  nodes?: Record<string, any>;
}

export interface BottleneckInfo {
  node_id: string;
  node_label: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  reason: string;
  impact: string;
  mitigation: string;
}

export interface SimulationResult {
  id: string;
  simulation_id: string;
  summary_metrics: {
    total_requests?: number;
    avg_throughput?: number;
    peak_throughput?: number;
    avg_latency?: number;
    p50_latency?: number;
    p90_latency?: number;
    p95_latency?: number;
    p99_latency?: number;
    overall_error_rate?: number;
    [key: string]: any;
  };
  time_series: MetricSnapshot[];
  node_metrics: Record<string, any>;
  bottlenecks: BottleneckInfo[];
}

export interface CostLineItem {
  component_id: string;
  component_type: string;
  component_label: string;
  resource_description: string;
  monthly_cost: number;
  details?: Record<string, any>;
}

export interface CostEstimate {
  provider: string;
  line_items: CostLineItem[];
  total_monthly: number;
  total_yearly: number;
  currency: string;
  disclaimer: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  architecture: Record<string, any>;
  created_at: string;
}

export interface LearningTopic {
  id: string;
  title: string;
  description: string;
  content: string;
  category: string;
  relatedComponentTypes?: string[];
  advantages?: string[];
  disadvantages?: string[];
  failureModes?: string[];
  exampleArchitectureId?: string | null;
}

export interface ValidationError {
  nodeId?: string;
  edgeId?: string;
  severity: 'warning' | 'error';
  message: string;
  suggestion?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

export interface ApiError {
  message: string;
  code?: string;
  detail?: string | any;
}
