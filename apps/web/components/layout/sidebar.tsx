'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Folder, LayoutTemplate } from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();

  // Hide global sidebar on the canvas editor page to maximize canvas space
  if (pathname?.startsWith('/editor/')) {
    return null;
  }

  const navItems = [
    { name: 'Projects', href: '/projects', icon: Folder },
    { name: 'Templates', href: '/templates', icon: LayoutTemplate },
  ];

  return (
    <aside className="w-56 border-r border-slate-200 dark:border-[#1e2330] bg-white dark:bg-[#0c0e14] p-3 hidden md:flex flex-col gap-6 h-full select-none z-10 transition-colors">
      <div className="flex flex-col gap-1">
        <div className="text-[10px] font-mono font-bold text-slate-500 dark:text-zinc-500 uppercase tracking-wider px-2.5 mb-1.5">
          Workspace
        </div>
        {navItems.map((item) => {
          const isActive = pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link 
              key={item.name}
              href={item.href} 
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive 
                  ? 'bg-slate-100 text-slate-900 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700/60 shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/40 dark:hover:text-zinc-200'
              }`}
            >
              <Icon 
                size={15} 
                className={isActive ? 'text-slate-900 dark:text-zinc-200' : 'text-slate-400 dark:text-zinc-500'}
              /> 
              <span>{item.name}</span>
              {isActive && (
                <div className="ml-auto w-1 h-1 rounded-full bg-blue-500 dark:bg-blue-400" />
              )}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
