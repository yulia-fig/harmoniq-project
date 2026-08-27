import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/api/proxy';

const clearGuestCookies = (response: NextResponse) => {
  response.cookies.delete('refreshToken');
  response.cookies.delete('sessionId');
  return response;
};

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get('refreshToken')?.value;
  const sessionId = request.cookies.get('sessionId')?.value;

  if (!refreshToken || !sessionId) {
    return clearGuestCookies(new NextResponse(null, { status: 204 }));
  }

  const response = await proxyToBackend(request, '/api/auth/session');

  // Invalid/expired refresh cookies are not an application error for a guest.
  if (response.status === 401) {
    return clearGuestCookies(new NextResponse(null, { status: 204 }));
  }

  return response;
}

export async function DELETE(request: NextRequest) {
  return proxyToBackend(request, '/api/auth/session');
}
