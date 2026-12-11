'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Show, UserButton, SignInButton, SignUpButton } from '@clerk/nextjs';
import { useThemeStore } from '../../stores/theme-store';
import { Sun, Moon, Cpu, FolderKanban, Layers } from 'lucide-react';
import { Button } from '../ui/button';

export function Header() {
  const { theme, setTheme } = useThemeStore();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [
    { name: 'Projects', href: '/projects', icon: FolderKanban },
    { name: 'Templates', href: '/templates', icon: Layers },
  ];

  const handleToggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  const isCurrentDark = mounted
    ? theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    : true;

  return (
    <header className="h-14 border-b border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#090a0f]/90 backdrop-blur-md text-slate-900 dark:text-slate-200 flex items-center justify-between px-5 z-50 shrink-0 transition-colors">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 dark:bg-zinc-900 dark:border-white/10 flex items-center justify-center text-blue-500 dark:text-blue-400 group-hover:border-blue-500/40 transition-colors shadow-sm">
            <Cpu size={16} />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
              SysDesign
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 dark:bg-white/[0.05] dark:border-white/[0.08] dark:text-zinc-400">
              Simulator
            </span>
          </div>
        </Link>

        <Show when="signed-in">
          <nav className="hidden md:flex items-center gap-1 border-l border-slate-200 dark:border-white/[0.08] pl-5">
            {navLinks.map((link) => {
              const isActive = pathname?.startsWith(link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold dark:bg-white/[0.08] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon size={13} className={isActive ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-zinc-500'} />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>
        </Show>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleToggleTheme}
          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.06] transition-colors"
          title={isCurrentDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {mounted ? (
            isCurrentDark ? <Sun size={16} /> : <Moon size={16} />
          ) : (
            <div className="w-4 h-4" />
          )}
        </button>

        <Show when="signed-in">
          <div className="flex items-center gap-3 pl-2 border-l border-slate-200 dark:border-white/[0.08]">
            <Link href="/projects">
              <Button size="sm" variant="ghost" className="h-8 px-2.5 text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.06] rounded-lg">
                Workspace
              </Button>
            </Link>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'w-7 h-7 rounded-full ring-1 ring-slate-200 dark:ring-white/20',
                },
              }}
            />
          </div>
        </Show>

        <Show when="signed-out">
          <div className="flex items-center gap-2">
            <SignInButton mode="modal">
              <Button variant="ghost" size="sm" className="h-8 px-3 text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.06] rounded-lg">
                Log in
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button size="sm" className="h-8 px-3.5 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 rounded-lg shadow-sm">
                Get Started
              </Button>
            </SignUpButton>
          </div>
        </Show>
      </div>
    </header>
  );
}
