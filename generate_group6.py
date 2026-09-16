import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "app/(auth)/layout.tsx": """export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex-1 flex items-center justify-center bg-slate-50 dark:bg-slate-900 w-full p-4">{children}</div>;
}""",
    "app/(auth)/login/page.tsx": """'use client';
import { useState } from 'react';
import { useAuthStore } from '../../../stores/auth-store';
import { useRouter } from 'next/navigation';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      router.push('/projects');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Card className="w-full max-w-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-center">Log in to SDS</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        <Button type="submit" className="w-full" isLoading={isLoading}>Log in</Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">Don't have an account? <Link href="/register" className="text-primary hover:underline">Sign up</Link></p>
    </Card>
  );
}""",
    "app/(auth)/register/page.tsx": """'use client';
import { useState } from 'react';
import { useAuthStore } from '../../../stores/auth-store';
import { useRouter } from 'next/navigation';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import Link from 'next/link';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { register, isLoading } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(email, username, password);
      router.push('/projects');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Card className="w-full max-w-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-center">Sign up for SDS</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <Input label="Username" type="text" value={username} onChange={e => setUsername(e.target.value)} required />
        <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        <Button type="submit" className="w-full" isLoading={isLoading}>Sign up</Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="text-primary hover:underline">Log in</Link></p>
    </Card>
  );
}""",
    "app/(dashboard)/layout.tsx": """import { Sidebar } from '../../components/layout/sidebar';
import { AuthGuard } from '../../features/auth/auth-guard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex h-full w-full">
        <Sidebar />
        <div className="flex-1 overflow-hidden h-full">
          {children}
        </div>
      </div>
    </AuthGuard>
  );
}""",
    "app/(dashboard)/projects/page.tsx": """'use client';
import { useEffect } from 'react';
import { useProjectStore } from '../../../stores/project-store';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';

export default function ProjectsPage() {
  const { projects, fetchProjects, isLoading } = useProjectStore();

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <div className="p-8 w-full h-full overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Your Projects</h1>
        <Button className="gap-2"><Plus size={16} /> New Project</Button>
      </div>
      
      {isLoading ? <div>Loading...</div> : projects.length === 0 ? (
        <div className="text-center py-20 text-slate-500">No projects yet. Create one to get started!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {projects.map(p => (
            <Link key={p.id} href={`/editor/${p.id}`}>
              <Card className="p-4 hover:border-primary cursor-pointer transition-colors">
                <h3 className="font-semibold text-lg">{p.name}</h3>
                <p className="text-sm text-slate-500 mt-1">{p.description}</p>
                <div className="mt-4 text-xs text-slate-400">Modified: {new Date(p.lastModified).toLocaleDateString()}</div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}""",
    "app/(dashboard)/editor/[id]/page.tsx": """'use client';
import React, { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { EditorCanvas } from '../../../../components/editor/editor-canvas';
import { ComponentPalette } from '../../../../components/editor/component-palette';
import { ConfigPanel } from '../../../../components/editor/config-panel';
import { EditorToolbar } from '../../../../components/editor/editor-toolbar';
import { SimulationConfigModal } from '../../../../components/editor/simulation-config-modal';
import { useKeyboardShortcuts } from '../../../../hooks/use-keyboard-shortcuts';

export default function EditorPage({ params }: { params: { id: string } }) {
  const [showSimModal, setShowSimModal] = useState(false);
  useKeyboardShortcuts();

  return (
    <div className="flex flex-col h-full w-full">
      <EditorToolbar onSimulate={() => setShowSimModal(true)} />
      <div className="flex flex-1 overflow-hidden">
        <ReactFlowProvider>
          <ComponentPalette />
          <EditorCanvas />
          <ConfigPanel />
        </ReactFlowProvider>
      </div>
      {showSimModal && <SimulationConfigModal onClose={() => setShowSimModal(false)} projectId={params.id} />}
    </div>
  );
}""",
    "components/editor/simulation-config-modal.tsx": """import React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { useSimulationStore } from '../../stores/simulation-store';
import { useRouter } from 'next/navigation';

export function SimulationConfigModal({ onClose, projectId }: { onClose: () => void, projectId: string }) {
  const startSimulation = useSimulationStore(s => s.startSimulation);
  const router = useRouter();

  const handleStart = async () => {
    await startSimulation(projectId, {});
    router.push(`/simulations/temp-id`);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-lg w-[400px]">
        <h2 className="text-xl font-bold mb-4">Configure Simulation</h2>
        <div className="space-y-4">
          <Select label="Traffic Pattern">
            <option value="constant">Constant</option>
            <option value="spike">Spike</option>
            <option value="ramp">Ramp</option>
          </Select>
          <Input label="Duration (s)" type="number" defaultValue="60" />
          <Input label="Requests per second" type="number" defaultValue="1000" />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleStart}>Run Simulation</Button>
        </div>
      </div>
    </div>
  );
}
""",
    "app/(dashboard)/simulations/[id]/page.tsx": """'use client';
import React from 'react';
import { useSimulationSocket } from '../../../../hooks/use-simulation-socket';
import { Card } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';

export default function SimulationPage({ params }: { params: { id: string } }) {
  const { isConnected } = useSimulationSocket(params.id);

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Simulation Results</h1>
        <div className="flex gap-2 items-center">
          <span className="text-sm">{isConnected ? 'Live' : 'Completed'}</span>
          <Button variant="outline">Export Report</Button>
        </div>
      </div>
      
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card className="p-4"><div className="text-sm text-slate-500">Avg Latency</div><div className="text-2xl font-bold">42ms</div></Card>
        <Card className="p-4"><div className="text-sm text-slate-500">P99 Latency</div><div className="text-2xl font-bold">120ms</div></Card>
        <Card className="p-4"><div className="text-sm text-slate-500">Throughput</div><div className="text-2xl font-bold">950 req/s</div></Card>
        <Card className="p-4"><div className="text-sm text-slate-500">Error Rate</div><div className="text-2xl font-bold">0.1%</div></Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card className="p-4 h-64 flex items-center justify-center border-dashed">
          <span className="text-slate-400">Throughput Chart Placeholder</span>
        </Card>
        <Card className="p-4 h-64 flex items-center justify-center border-dashed">
          <span className="text-slate-400">Latency Chart Placeholder</span>
        </Card>
      </div>
    </div>
  );
}"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 6 created.")
