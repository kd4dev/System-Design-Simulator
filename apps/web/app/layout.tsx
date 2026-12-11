import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { Header } from '../components/layout/header';
import { ToastContainer } from '../components/ui/toast';
import { CommandPalette } from '../components/ui/command-palette';
import { AuthTokenSync } from '../features/auth/auth-token-sync';
import { ThemeInitializer } from '../components/layout/theme-initializer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'System Design Simulator',
  description: 'Design, simulate, and analyze distributed system architectures',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning className="h-full">
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html: `
                try {
                  var t = localStorage.getItem('theme');
                  var isDark = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              `,
            }}
          />
        </head>
        <body className={`${inter.className} h-full flex flex-col overflow-hidden bg-slate-50 dark:bg-[#090a0f] text-slate-900 dark:text-slate-100 transition-colors duration-150`}>
          <ThemeInitializer />
          <AuthTokenSync />
          <Header />
          <main className="flex-1 flex overflow-hidden">
            {children}
          </main>
          <ToastContainer />
          <CommandPalette />
        </body>
      </html>
    </ClerkProvider>
  );
}
