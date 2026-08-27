'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { QueryProvider } from './QueryProvider';
import { restoreSession } from '@/features/auth/session/session.service';
import { useAuthStore } from '@/store/auth.store';

const PUBLIC_AUTH_ROUTES = ['/login', '/register', '/photo'];

async function hasSessionCookies(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/session/status', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    return response.ok && response.status === 200;
  } catch {
    return false;
  }
}

export function AppProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setRefreshing = useAuthStore((state) => state.setRefreshing);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      if (PUBLIC_AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
        clearSession();
        setRefreshing(false);
        setInitialized(true);
        return;
      }

      // The home page is public. Initialize it immediately so a guest never
      // gets blocked by session restoration or a failed auth request.
      if (pathname === '/') {
        setRefreshing(false);
        setInitialized(true);

        if (!(await hasSessionCookies()) || cancelled) return;

        try {
          const session = await restoreSession();
          if (cancelled) return;
          if (session) setSession(session.user, session.accessToken);
          else clearSession();
        } catch {
          if (!cancelled) clearSession();
        }
        return;
      }

      setRefreshing(true);
      try {
        const session = await restoreSession();
        if (cancelled) return;
        if (session) setSession(session.user, session.accessToken);
        else clearSession();
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) {
          setRefreshing(false);
          setInitialized(true);
        }
      }
    }

    void restore();
    return () => { cancelled = true; };
  }, [pathname, clearSession, setInitialized, setRefreshing, setSession]);

  return <QueryProvider>{children}<Toaster position="top-right" toastOptions={{ duration: 4000 }} /></QueryProvider>;
}
