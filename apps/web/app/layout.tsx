import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Header } from '../components/layout/header';
import { ToastContainer } from '../components/ui/toast';
import { CommandPalette } from '../components/ui/command-palette';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'System Design Simulator',
  description: 'Design, simulate, and analyze distributed system architectures',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="dark h-full">
      <body className={`${inter.className} h-full flex flex-col overflow-hidden`}>
        <Header />
        <main className="flex-1 flex overflow-hidden">
          {children}
        </main>
        <ToastContainer />
        <CommandPalette />
      </body>
    </html>
  );
}
