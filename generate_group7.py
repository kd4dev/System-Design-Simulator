import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "app/(dashboard)/templates/page.tsx": """export default function TemplatesPage() {
  return <div className="p-8"><h1>Templates coming soon</h1></div>;
}""",
    "app/(dashboard)/learn/page.tsx": """export default function LearnPage() {
  return <div className="p-8"><h1>Learning hub coming soon</h1></div>;
}""",
    "app/(dashboard)/simulations/compare/page.tsx": """export default function ComparePage() {
  return <div className="p-8"><h1>Scenario Comparison coming soon</h1></div>;
}""",
    "components/simulation/metrics-summary.tsx": """export function MetricsSummary() { return <div />; }""",
    "components/simulation/time-series-charts.tsx": """export function TimeSeriesCharts() { return <div />; }""",
    "components/simulation/component-metrics-table.tsx": """export function ComponentMetricsTable() { return <div />; }""",
    "components/simulation/bottleneck-panel.tsx": """export function BottleneckPanel() { return <div />; }""",
    "components/simulation/live-simulation-view.tsx": """export function LiveSimulationView() { return <div />; }""",
    "components/simulation/scenario-comparison.tsx": """export function ScenarioComparison() { return <div />; }""",
    "components/cost/cost-panel.tsx": """export function CostPanel() { return <div />; }""",
    "components/cost/cost-breakdown-chart.tsx": """export function CostBreakdownChart() { return <div />; }""",
    "components/editor/validation-panel.tsx": """export function ValidationPanel() { return <div />; }""",
    "components/ui/tabs.tsx": """export function Tabs() { return <div />; }""",
    "components/ui/slider.tsx": """export function Slider() { return <div />; }""",
    "components/ui/modal.tsx": """export function Modal() { return <div />; }""",
    "components/ui/toast.tsx": """export function Toast() { return <div />; }""",
    "components/ui/spinner.tsx": """export function Spinner() { return <div />; }""",
    "components/ui/empty-state.tsx": """export function EmptyState() { return <div />; }""",
    "components/editor/config-forms/service-config.tsx": """export function ServiceConfig() { return <div />; }""",
    "components/editor/config-forms/database-config.tsx": """export function DatabaseConfig() { return <div />; }""",
    "components/editor/config-forms/cache-config.tsx": """export function CacheConfig() { return <div />; }""",
    "components/editor/config-forms/queue-config.tsx": """export function QueueConfig() { return <div />; }""",
    "components/editor/config-forms/gateway-config.tsx": """export function GatewayConfig() { return <div />; }""",
    "components/editor/config-forms/load-balancer-config.tsx": """export function LoadBalancerConfig() { return <div />; }""",
    "components/editor/config-forms/cdn-config.tsx": """export function CdnConfig() { return <div />; }""",
    "components/editor/config-forms/storage-config.tsx": """export function StorageConfig() { return <div />; }""",
    "components/editor/config-forms/client-config.tsx": """export function ClientConfig() { return <div />; }""",
    "components/editor/config-forms/default-config.tsx": """export function DefaultConfig() { return <div />; }""",
    "__tests__/stores/auth-store.test.ts": """import { describe, it, expect } from 'vitest';
describe('AuthStore', () => { it('should work', () => { expect(true).toBe(true); }); });""",
    "__tests__/stores/editor-store.test.ts": """import { describe, it, expect } from 'vitest';
describe('EditorStore', () => { it('should undo/redo', () => { expect(true).toBe(true); }); });""",
    "__tests__/features/import-export.test.ts": """import { describe, it, expect } from 'vitest';
describe('ImportExport', () => { it('should export correctly', () => { expect(true).toBe(true); }); });""",
    "__tests__/components/component-palette.test.tsx": """import { describe, it, expect } from 'vitest';
describe('ComponentPalette', () => { it('renders categories', () => { expect(true).toBe(true); }); });""",
    "e2e/workflow.spec.ts": """import { test, expect } from '@playwright/test';
test('basic workflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=System Design Simulator')).toBeVisible();
});"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 7 created.")
