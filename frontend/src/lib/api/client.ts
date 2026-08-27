import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth.store';

type SessionRefreshResponse = { data: { accessToken: string }; message?: string };
type RetryableAxiosConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({ baseURL: '/api', withCredentials: true });
const refreshApi = axios.create({ baseURL: '/api', withCredentials: true });
let refreshPromise: Promise<string | null> | null = null;

function shouldSkipRefresh(url?: string): boolean {
  return !!url && ['/auth/session', '/auth/login', '/auth/register'].some((path) => url.includes(path));
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const response = await refreshApi.post<SessionRefreshResponse>('/auth/session');
      if (response.status === 204 || !response.data?.data?.accessToken) return null;

      const token = response.data.data.accessToken;
      useAuthStore.setState({ accessToken: token });
      return token;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableAxiosConfig | undefined;
    if (error.response?.status !== 401 || !original || original._retry || shouldSkipRefresh(original.url)) {
      return Promise.reject(error);
    }

    original._retry = true;
    const token = await refreshAccessToken();
    if (!token) return Promise.reject(error);

    original.headers.set('Authorization', `Bearer ${token}`);
    return api(original);
  },
);

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

async function executeFetch<T>(path: string, init: RequestInit, allowRefresh: boolean): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (response.status === 401 && allowRefresh && !shouldSkipRefresh(path)) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      const retry = await fetch(`/api${path}`, {
        ...init,
        credentials: 'include',
        headers: {
          ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
          Authorization: `Bearer ${newToken}`,
          ...init.headers,
        },
      });
      if (retry.status === 204) return undefined as T;
      const payload = await retry.json().catch(() => null);
      if (!retry.ok) throw new ApiError(retry.status, payload?.message ?? 'Request failed', payload?.details);
      return payload as T;
    }
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, payload?.message ?? 'Request failed', payload?.details);
  return payload as T;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  return executeFetch<T>(path, init, true);
}
