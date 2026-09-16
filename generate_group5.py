import os

base_path = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/web"

files = {
    "components/editor/editor-toolbar.tsx": """'use client';
import React from 'react';
import { Button } from '../ui/button';
import { useEditorStore } from '../../stores/editor-store';
import { Play, Save, CheckCircle, AlertTriangle, Download, Undo, Redo } from 'lucide-react';

export function EditorToolbar({ onSimulate }: { onSimulate: () => void }) {
  const { isDirty, undo, redo, undoStack, redoStack } = useEditorStore();

  return (
    <div className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={undo} disabled={undoStack.length === 0}><Undo size={16} /></Button>
        <Button variant="ghost" size="sm" onClick={redo} disabled={redoStack.length === 0}><Redo size={16} /></Button>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="flex items-center mr-4 text-sm text-slate-500">
          {isDirty ? <span className="flex items-center gap-1"><AlertTriangle size={14} className="text-warning" /> Unsaved changes</span> : <span className="flex items-center gap-1"><CheckCircle size={14} className="text-healthy" /> Saved</span>}
        </div>
        <Button variant="outline" size="sm" className="gap-2"><Download size={16} /> Export</Button>
        <Button variant="primary" size="sm" className="gap-2" onClick={onSimulate}><Play size={16} /> Simulate</Button>
      </div>
    </div>
  );
}
""",
    "components/layout/header.tsx": """import React from 'react';
import Link from 'next/link';
import { useAuthStore } from '../../stores/auth-store';
import { useThemeStore } from '../../stores/theme-store';
import { Sun, Moon, LogOut } from 'lucide-react';
import { Button } from '../ui/button';

export function Header() {
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between px-6">
      <div className="flex items-center gap-6">
        <Link href="/" className="font-bold text-xl text-primary">SDS</Link>
        {user && (
          <nav className="hidden md:flex gap-4 text-sm font-medium">
            <Link href="/projects" className="hover:text-primary">Projects</Link>
            <Link href="/templates" className="hover:text-primary">Templates</Link>
            <Link href="/learn" className="hover:text-primary">Learn</Link>
          </nav>
        )}
      </div>
      <div className="flex items-center gap-4">
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {user ? (
          <div className="flex items-center gap-4">
            <span className="text-sm">{user.username}</span>
            <Button variant="ghost" size="sm" onClick={logout}><LogOut size={16} /></Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link href="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link href="/register"><Button variant="primary" size="sm">Sign up</Button></Link>
          </div>
        )}
      </div>
    </header>
  );
}
""",
    "components/layout/sidebar.tsx": """import React from 'react';
import Link from 'next/link';
import { Folder, LayoutTemplate, BookOpen, Activity } from 'lucide-react';

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 hidden md:flex flex-col gap-2 h-full">
      <Link href="/projects" className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-sm font-medium"><Folder size={18}/> Projects</Link>
      <Link href="/templates" className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-sm font-medium"><LayoutTemplate size={18}/> Templates</Link>
      <Link href="/learn" className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-sm font-medium"><BookOpen size={18}/> Learn</Link>
    </aside>
  );
}
""",
    "app/layout.tsx": """import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Header } from '../components/layout/header';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'System Design Simulator',
  description: 'Design, simulate, and analyze distributed system architectures',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${inter.className} min-h-screen flex flex-col`}>
        <Header />
        <main className="flex-1 flex overflow-hidden">
          {children}
        </main>
      </body>
    </html>
  );
}
""",
    "app/page.tsx": """import Link from 'next/link';
import { Button } from '../components/ui/button';

export default function LandingPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-900 w-full">
      <h1 className="text-5xl font-extrabold mb-6 tracking-tight">System Design Simulator</h1>
      <p className="text-xl text-slate-600 dark:text-slate-400 mb-10 max-w-2xl">Design, simulate, and analyze distributed system architectures with real-time traffic generation and performance insights.</p>
      <div className="flex gap-4">
        <Link href="/register"><Button size="lg">Get Started</Button></Link>
        <Link href="/templates"><Button variant="outline" size="lg">View Templates</Button></Link>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-20 max-w-6xl w-full">
        {['Architecture Editor', 'Traffic Simulation', 'Performance Analysis', 'Cloud Cost Estimation'].map(feature => (
          <div key={feature} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm">
            <h3 className="font-semibold text-lg mb-2">{feature}</h3>
            <p className="text-slate-500 text-sm">Interactive tools to design and analyze your system accurately.</p>
          </div>
        ))}
      </div>
    </div>
  );
}
""",
    "features/auth/auth-guard.tsx": """'use client';
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../stores/auth-store';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, token, isLoading, loadUser } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    if (!isLoading && !token && !user) {
      router.push('/login');
    }
  }, [isLoading, token, user, router]);

  if (isLoading || (!token && !user)) return <div className="flex items-center justify-center h-full w-full">Loading...</div>;

  return <>{children}</>;
}
"""
}

for path, content in files.items():
    full_path = os.path.join(base_path, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w') as f:
        f.write(content)

print("Group 5 created.")
