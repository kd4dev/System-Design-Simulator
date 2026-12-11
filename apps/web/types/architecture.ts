export interface NodePosition {
  x: number;
  y: number;
}

export type ComponentType =
  | 'client'
  | 'dns'
  | 'api-gateway'
  | 'load-balancer'
  | 'reverse-proxy'
  | 'cdn'
  | 'server'
  | 'microservice'
  | 'worker'
  | 'container'
  | 'lambda'
  | 'auth-service'
  | 'postgresql'
  | 'mysql'
  | 'mongodb'
  | 'object-storage'
  | 'elasticsearch'
  | 'redis'
  | 'cache'
  | 'rate-limiter'
  | 'circuit-breaker'
  | 'kafka'
  | 'message-queue'
  | 'notification'
  | 'external-api';

export type ComponentCategory = 'traffic' | 'compute' | 'storage' | 'performance' | 'other';
export type NodeStatus = 'healthy' | 'warning' | 'hot' | 'critical' | 'idle';

export interface ArchitectureNode {
  id: string;
  type: string;
  position: NodePosition;
  data: {
    label: string;
    componentType: ComponentType;
    config: Record<string, any>;
    status?: NodeStatus;
    metrics?: {
      throughput: number;
      latency: number;
      utilization: number;
      queue_depth: number;
      error_rate: number;
      dropped?: number;
    };
  };
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  type?: string;
  animated?: boolean;
  config?: {
    trafficPercentage?: number;
    weight?: number;
  };
}

export interface ArchitectureDefinition {
  schemaVersion?: string;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  version?: string;
  settings?: Record<string, any>;
}

export interface TrafficSegment {
  startTime: number;
  endTime: number;
  rate: number;
}

export interface TrafficPattern {
  type: 'constant' | 'ramp' | 'burst' | 'spike' | 'custom';
  rate?: number;
  start_rate?: number;
  end_rate?: number;
  base_rate?: number;
  burst_rate?: number;
  burst_duration?: number;
  burst_interval?: number;
  spike_rate?: number;
  spike_at?: number;
  segments?: TrafficSegment[];
}

export interface SimulationSettings {
  trafficPattern: TrafficPattern;
  duration: number;
  seed?: number;
  timeStep?: number;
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
  warnings?: ValidationError[];
}
