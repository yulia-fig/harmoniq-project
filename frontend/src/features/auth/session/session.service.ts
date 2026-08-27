// frontend/src/features/auth/session/session.service.ts

import axios from 'axios';
import { api } from '@/lib/api/client';
import type { CurrentUserResponse, SessionResponse } from './session.types';

export async function restoreSession(): Promise<{
  user: CurrentUserResponse['data'];
  accessToken: string;
} | null> {
  try {
    const sessionResponse = await api.post<SessionResponse>('/auth/session');

    if (sessionResponse.status === 204 || !sessionResponse.data?.data?.accessToken) {
      return null;
    }

    const accessToken = sessionResponse.data.data.accessToken;

    const userResponse = await api.get<CurrentUserResponse>('/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    return {
      user: userResponse.data.data,
      accessToken,
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  await api.delete('/auth/session');
}
