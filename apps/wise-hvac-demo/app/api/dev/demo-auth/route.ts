import { NextResponse } from 'next/server';
import { createHmac, randomBytes } from 'crypto';

const DEMO_OWNER_ID = 'hvac-suite-demo-owner';

/**
 * Local DEMO only: mints the same HS256 JWT shape the API accepts and sets auth cookies.
 * Refused unless WISE_HVAC_DEMO_MODE=true and NODE_ENV is not production.
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production' || process.env.WISE_HVAC_DEMO_MODE !== 'true') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'JWT_SECRET is not set on the demo app' }, { status: 500 });
  }

  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: DEMO_OWNER_ID,
      email: 'demo-owner@example.invalid',
      iat: Math.floor(Date.now() / 1000),
    }),
  ).toString('base64url');
  const data = `${header}.${payload}`;
  const sig = createHmac('sha256', secret).update(data).digest('base64url');
  const accessToken = `${data}.${sig}`;

  const { searchParams } = new URL(request.url);
  const redirect = searchParams.get('redirect') || '/office';
  const safeRedirect = redirect.startsWith('/office') ? redirect : '/office';

  const response = NextResponse.redirect(new URL(`/wise-hvac-demo${safeRedirect}`, request.url));
  response.cookies.set('wise2_access_token', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  response.cookies.set(
    'wise2_user',
    JSON.stringify({
      id: DEMO_OWNER_ID,
      email: 'demo-owner@example.invalid',
      name: 'DEMO Owner',
    }),
    { httpOnly: false, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 },
  );
  response.cookies.set('wise2_demo_csrf', randomBytes(16).toString('hex'), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60,
  });
  return response;
}