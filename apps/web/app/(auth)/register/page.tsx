'use client';
import { useState } from 'react';
import { useAuthStore } from '../../../stores/auth-store';
import { useRouter } from 'next/navigation';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { toast } from '../../../stores/toast-store';
import { AlertCircle, Lock, Mail, User, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { register, isLoading } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    try {
      await register(email.trim(), username.trim(), password);
      toast.success('Account created successfully');
      router.push('/projects');
    } catch (err: any) {
      const msg = err.message || 'Registration failed. User or email may already exist.';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <Card className="w-full p-8 bg-[#0a0a0a] border-white/10 rounded-[2rem] shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
      
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-slate-300 mb-4">
          <Sparkles size={12} className="text-purple-400" /> Get Started
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white">Create SDS Account</h2>
        <p className="text-xs text-slate-400 mt-2">Start modeling distributed architectures with mathematical precision</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2.5">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Mail size={12} className="text-slate-500" /> Email Address
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="developer@company.com"
            required
            className="bg-black/60 border-white/10 text-xs h-10 text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
            <User size={12} className="text-slate-500" /> Username
          </label>
          <Input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="johndoe"
            required
            className="bg-black/60 border-white/10 text-xs h-10 text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Lock size={12} className="text-slate-500" /> Password
          </label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            className="bg-black/60 border-white/10 text-xs h-10 text-slate-100"
          />
        </div>

        <Button
          type="submit"
          className="w-full h-11 bg-white hover:bg-slate-200 text-black font-semibold text-xs rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.15)] mt-6"
          isLoading={isLoading}
        >
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link href="/login" className="text-blue-400 hover:text-blue-300 font-semibold transition-colors">
          Log in
        </Link>
      </p>
    </Card>
  );
}