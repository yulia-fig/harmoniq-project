import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL;

type HeadersWithSetCookie = Headers & {
  getSetCookie?: () => string[];
};

export async function proxyToBackend(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  if (!BACKEND_URL) {
    return NextResponse.json(
      { status: 500, message: 'BACKEND_URL is not configured' },
      { status: 500 },
    );
  }

  const url = new URL(backendPath, BACKEND_URL);
  url.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');

  // Forward the browser cookies explicitly to the backend.
  const cookie = request.headers.get('cookie');
  if (cookie) {
    headers.set('cookie', cookie);
  }

  const method = request.method;
  const hasBody = !['GET', 'HEAD'].includes(method);
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const response = await fetch(url, {
    method,
    headers,
    body,
    redirect: 'manual',
    cache: 'no-store',
  });

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('set-cookie');

  // A backend can send multiple Set-Cookie headers. They must be forwarded
  // separately so the browser can store refreshToken and sessionId correctly.
  const setCookies = (response.headers as HeadersWithSetCookie).getSetCookie?.() ?? [];
  for (const setCookie of setCookies) {
    responseHeaders.append('set-cookie', setCookie);
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}
