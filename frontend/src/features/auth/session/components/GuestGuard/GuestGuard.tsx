// frontend/src/features/auth/session/components/GuestGuard/GuestGuard.tsx
'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { restoreSession } from '../../session.service';
import { useAuthStore } from '@/store/auth.store';

type GuestGuardProps = { children: ReactNode };

export default function GuestGuard({ children }: GuestGuardProps) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    if (isInitialized) return;
    let cancelled = false;

    const initializeSession = async () => {
      try {
        const session = await restoreSession();
        if (cancelled) return;
        if (session) setSession(session.user, session.accessToken);
        else clearSession();
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setInitialized(true);
      }
    };

    void initializeSession();
    return () => { cancelled = true; };
  }, [clearSession, isInitialized, setInitialized, setSession]);

  useEffect(() => {
    if (isInitialized && isAuthenticated) router.replace('/');
  }, [isAuthenticated, isInitialized, router]);

  if (!isInitialized) return <div>Loading...</div>;
  if (isAuthenticated) return null;
  return children;
}
