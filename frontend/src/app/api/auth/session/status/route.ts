import { NextRequest, NextResponse } from 'next/server';

export function GET(request: NextRequest) {
  const hasRefreshToken = Boolean(request.cookies.get('refreshToken')?.value);
  const hasSessionId = Boolean(request.cookies.get('sessionId')?.value);

  return new NextResponse(null, {
    status: hasRefreshToken && hasSessionId ? 200 : 204,
    headers: { 'Cache-Control': 'no-store' },
  });
}
