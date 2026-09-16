'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../stores/auth-store';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, token, isLoading, loadUser } = useAuthStore();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    if (isMounted && !isLoading && !token && !user) {
      router.push('/login');
    }
  }, [isMounted, isLoading, token, user, router]);

  if (!isMounted || isLoading || (!token && !user)) return <div className="flex items-center justify-center h-full w-full">Loading...</div>;

  return <>{children}</>;
}
