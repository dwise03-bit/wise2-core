import { NextRequest, NextResponse } from 'next/server';
import { getWise2AccessToken } from '@/lib/session';
import { getApiBaseUrl } from '@/lib/oauth';

export const dynamic = 'force-dynamic';

type RouteParams = { params: { path: string[] } };

async function proxy(request: NextRequest, { params }: RouteParams) {
  const segments = params.path ?? [];
  const relativePath = segments.join('/');
  const isPublic = segments[0] === 'public';

  const accessToken = await getWise2AccessToken();
  if (!isPublic && !accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const search = request.nextUrl.search;
  const upstream = `${getApiBaseUrl()}/hvac-suite/${relativePath}${search}`;

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('Content-Type', contentType);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer();
  }

  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
    });

    const responseBody = await response.arrayBuffer();
    const outHeaders = new Headers();
    const upstreamType = response.headers.get('content-type');
    if (upstreamType) outHeaders.set('Content-Type', upstreamType);

    return new NextResponse(responseBody, {
      status: response.status,
      headers: outHeaders,
    });
  } catch (error) {
    console.error('HVAC suite proxy error:', error);
    return NextResponse.json({ error: 'Upstream HVAC suite unavailable' }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;