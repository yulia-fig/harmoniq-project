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

  // The browser talks to the same-origin Next proxy. Forward its HttpOnly
  // auth cookies to the backend explicitly.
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

  // Preserve every Set-Cookie header independently. The backend issues both
  // refreshToken and sessionId and the browser must receive both cookies.
  const setCookies =
    (response.headers as HeadersWithSetCookie).getSetCookie?.() ?? [];

  for (const setCookie of setCookies) {
    responseHeaders.append('set-cookie', setCookie);
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}
