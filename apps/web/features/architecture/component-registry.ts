import { ComponentDefinition, ComponentType, ComponentCategory } from '../../types/editor';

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

import {
  User,
  Network,
  SplitSquareHorizontal,
  ArrowLeftRight,
  Globe,
  Server,
  Box,
  Cpu,
  Package,
  Database,
  HardDrive,
  Zap,
  Repeat,
  List,
  Cloud,
  Shield,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  User,
  Network,
  SplitSquareHorizontal,
  ArrowLeftRight,
  Globe,
  Server,
  Box,
  Cpu,
  Package,
  Database,
  HardDrive,
  Zap,
  Repeat,
  List,
  Cloud,
  Shield,
};

export const getComponentIcon = (iconName: string): LucideIcon => {
  return ICON_MAP[iconName] || Box;
};

export const getDefaultConfig = (type: ComponentType) => {
  return COMPONENT_DEFINITIONS[type]?.defaultConfig || {};
};

