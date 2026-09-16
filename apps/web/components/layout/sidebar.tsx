'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Folder, LayoutTemplate, BookOpen, GitCompare } from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Projects', href: '/projects', icon: Folder },
    { name: 'Templates', href: '/templates', icon: LayoutTemplate },
    { name: 'Learn', href: '/learn', icon: BookOpen },
    { name: 'Compare Runs', href: '/simulations/compare', icon: GitCompare },
  ];

  return (
    <aside className="w-64 border-r border-white/5 bg-[#0a0a0a] p-4 hidden md:flex flex-col gap-6 h-full select-none z-10">
      <div className="flex flex-col gap-1">
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2">Workspace</div>
        {navItems.map((item) => {
          const isActive = pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link 
              key={item.name}
              href={item.href} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive 
                  ? 'bg-blue-600/10 text-blue-400' 
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Icon 
                size={18} 
                className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-400'} transition-colors`}
              /> 
              {item.name}
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              )}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
