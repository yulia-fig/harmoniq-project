// frontend/src/features/auth/session/session.service.ts

import { api, refreshAccessToken } from '@/lib/api/client';
import type { CurrentUserResponse } from './session.types';

export async function restoreSession(): Promise<{
  user: CurrentUserResponse['data'];
  accessToken: string;
}> {
  // The refresh/session endpoint authenticates with HttpOnly refreshToken and
  // sessionId cookies. The shared helper stores the returned access token in
  // Zustand before the authenticated user request is made.
  const accessToken = await refreshAccessToken();

  const userResponse = await api.get<CurrentUserResponse>('/users/me');

  return {
    user: userResponse.data.data,
    accessToken,
  };
}

export async function logout(): Promise<void> {
  await api.delete('/auth/session');
}
