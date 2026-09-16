'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '../../stores/auth-store';
import { useThemeStore } from '../../stores/theme-store';
import { Sun, Moon, LogOut, Hexagon } from 'lucide-react';
import { Button } from '../ui/button';

export function Header() {
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const pathname = usePathname();

  const navLinks = [
    { name: 'Projects', href: '/projects' },
    { name: 'Templates', href: '/templates' },
    { name: 'Learn', href: '/learn' },
  ];

  return (
    <header className="h-16 border-b border-white/5 bg-black text-slate-200 flex items-center justify-between px-6 z-50">
      <div className="flex items-center gap-8">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-slate-100 hover:text-white transition-colors group">
          <div className="bg-blue-600/20 p-1.5 rounded-lg border border-blue-500/30 group-hover:border-blue-500/50 transition-colors">
            <Hexagon size={18} className="text-blue-400 group-hover:text-blue-300" />
          </div>
          <span className="tracking-tight">SysDesign</span>
        </Link>
        {user && (
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = pathname?.startsWith(link.href);
              return (
                <Link 
                  key={link.name}
                  href={link.href} 
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                    isActive 
                      ? 'bg-white/10 text-white' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
          className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {user ? (
          <div className="flex items-center gap-3 pl-3 border-l border-white/10">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-slate-200">{user.username}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-violet-600 flex items-center justify-center text-white font-bold text-xs uppercase shadow-inner">
              {user.username.charAt(0)}
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={logout}
              className="p-2 h-auto text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
            >
              <LogOut size={16} />
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link href="/login"><Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-white/10">Log in</Button></Link>
            <Link href="/register"><Button size="sm" className="bg-white text-black hover:bg-slate-200 font-semibold shadow-[0_0_15px_rgba(255,255,255,0.2)]">Sign up</Button></Link>
          </div>
        )}
      </div>
    </header>
  );
}
