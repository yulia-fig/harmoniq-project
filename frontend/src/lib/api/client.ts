import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';

import { useAuthStore } from '@/store/auth.store';

type SessionRefreshResponse = {
  data: {
    accessToken: string;
  };
  message?: string;
};

type RetryableAxiosConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

// Refresh uses a separate client so a 401 from /auth/session cannot recurse
// through the main response interceptor.
const refreshApi = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

// Share one refresh request between concurrent 401 responses.
let refreshPromise: Promise<string> | null = null;

function shouldSkipRefresh(url?: string): boolean {
  if (!url) {
    return false;
  }

  return (
    url.includes('/auth/session') ||
    url.includes('/auth/login') ||
    url.includes('/auth/register')
  );
}

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      // refreshToken and sessionId are HttpOnly cookies. With credentials
      // enabled they are sent to the same-origin Next proxy, which forwards
      // them to the backend.
      const response =
        await refreshApi.post<SessionRefreshResponse>('/auth/session');

      const newAccessToken = response.data.data.accessToken;

      useAuthStore.setState({
        accessToken: newAccessToken,
      });

      return newAccessToken;
    } catch (error) {
      useAuthStore.getState().clearSession();
      throw error;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Attach the current access token to every authenticated axios request.
api.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});

// On an expired access token, refresh through the HttpOnly cookie session and
// retry the original request exactly once with the new access token.
api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as
      | RetryableAxiosConfig
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();

      originalRequest.headers.set(
        'Authorization',
        `Bearer ${newAccessToken}`,
      );

      return api(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  },
);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);

    this.name = 'ApiError';
  }
}

async function executeFetch<T>(
  path: string,
  init: RequestInit,
  allowRefresh: boolean,
): Promise<T> {
  const accessToken = useAuthStore.getState().accessToken;

  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...init.headers,
      ...(accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {}),
    },
  });

  if (
    response.status === 401 &&
    allowRefresh &&
    !shouldSkipRefresh(path)
  ) {
    const newAccessToken = await refreshAccessToken();

    const retryResponse = await fetch(`/api${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init.body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...init.headers,
        Authorization: `Bearer ${newAccessToken}`,
      },
    });

    if (retryResponse.status === 204) {
      return undefined as T;
    }

    const retryPayload = await retryResponse.json().catch(() => null);

    if (!retryResponse.ok) {
      throw new ApiError(
        retryResponse.status,
        retryPayload?.message ?? 'Request failed',
        retryPayload?.details,
      );
    }

    return retryPayload as T;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.message ?? 'Request failed',
      payload?.details,
    );
  }

  return payload as T;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  return executeFetch<T>(path, init, true);
}
