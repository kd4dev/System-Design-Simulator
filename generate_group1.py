import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "package.json": """{
  "name": "system-design-simulator-web",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@xyflow/react": "^12.0.0",
    "zustand": "^5.0.0",
    "recharts": "^2.12.0",
    "lucide-react": "^0.400.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.5.0",
    "zod": "^3.23.0",
    "js-yaml": "^4.1.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/js-yaml": "^4.0.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/postcss": "^4.0.0",
    "postcss": "^8.4.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "^15.0.0",
    "vitest": "^2.0.0",
    "@testing-library/react": "^16.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "@playwright/test": "^1.45.0",
    "jsdom": "^24.0.0"
  }
}""",
    "next.config.ts": """import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  },
};

export default nextConfig;""",
    "tsconfig.json": """{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}""",
    "postcss.config.mjs": """export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};""",
    "tailwind.config.ts": """import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#3b82f6',
          dark: '#2563eb',
        },
        healthy: '#22c55e',
        warning: '#f59e0b',
        hot: '#f97316',
        critical: '#ef4444',
      }
    }
  },
  plugins: [],
};

export default config;""",
    "vitest.config.ts": """import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});""",
    "playwright.config.ts": """import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:3000',
  },
});""",
    ".eslintrc.json": """{
  "extends": ["next/core-web-vitals"]
}""",
    "app/globals.css": """@import "tailwindcss";

@theme {
  --color-primary: #3b82f6;
  --color-primary-dark: #2563eb;
  --color-healthy: #22c55e;
  --color-warning: #f59e0b;
  --color-hot: #f97316;
  --color-critical: #ef4444;
  --color-background: #ffffff;
  --color-foreground: #000000;
}

@custom-variant dark (&:is(.dark *));

.dark {
  --color-background: #0f172a;
  --color-foreground: #f8fafc;
}

body {
  background-color: var(--color-background);
  color: var(--color-foreground);
}""",
    "types/architecture.ts": """export interface NodePosition { x: number; y: number; }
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
""",
    "types/api.ts": """export interface User {
  id: string;
  username: string;
  email: string;
}
export interface Project {
  id: string;
  name: string;
  description: string;
  lastModified: string;
}
export interface ProjectList {
  projects: Project[];
}
export interface Simulation {
  id: string;
  projectId: string;
  name: string;
  status: string;
}
export interface SimulationResult {
  id: string;
  summary: any;
}
export interface CostLineItem {
  component: string;
  resource: string;
  monthlyCost: number;
}
export interface CostEstimate {
  totalMonthly: number;
  totalYearly: number;
  items: CostLineItem[];
}
export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  preview: string;
}
export interface LearningTopic {
  id: string;
  title: string;
  description: string;
  category: string;
  content: string;
}
export interface ApiError {
  message: string;
  code?: string;
}
""",
    "types/editor.ts": """import { ComponentType, ComponentCategory } from './architecture';
export interface ComponentDefinition {
  type: ComponentType;
  label: string;
  category: ComponentCategory;
  icon: string;
  description: string;
  defaultConfig: any;
  handles: any[];
  color: string;
}
export interface EditorCommand {
  type: string;
  data: any;
}
"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 1 created.")
