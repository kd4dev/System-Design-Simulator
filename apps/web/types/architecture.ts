export interface NodePosition { x: number; y: number; }
export type ComponentType = 'client' | 'api-gateway' | 'load-balancer' | 'reverse-proxy' | 'cdn' | 'server' | 'microservice' | 'worker' | 'container' | 'postgresql' | 'mysql' | 'mongodb' | 'object-storage' | 'redis' | 'kafka' | 'message-queue' | 'external-api' | 'cache' | 'rate-limiter';
export type ComponentCategory = 'traffic' | 'compute' | 'storage' | 'performance' | 'other';
export type NodeStatus = 'healthy' | 'warning' | 'hot' | 'critical' | 'idle';

export interface ArchitectureNode {
  id: string;
  type: string;
  position: NodePosition;
  data: {
    label: string;
    componentType: ComponentType;
    config: any;
    status?: NodeStatus;
    metrics?: any;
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
}

export interface ArchitectureDefinition {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  version: string;
}

export interface TrafficSegment {
  duration: number;
  rate: number;
}
export interface TrafficPattern {
  type: 'constant' | 'ramp' | 'burst' | 'spike' | 'custom';
  rate?: number;
  duration?: number;
  segments?: TrafficSegment[];
}
export interface SimulationSettings {
  pattern: TrafficPattern;
  seed?: number;
  name?: string;
}

export interface ValidationError {
  nodeId?: string;
  severity: 'warning' | 'error';
  message: string;
}
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
