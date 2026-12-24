import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import {
  isLocalDemoHost,
  mintHs256Jwt,
  resolveDemoPersonaUserId,
  sanitizeDemoRedirect,
} from '@/lib/demo-auth-security';

/**
 * Local DEMO only: sets auth cookies for seeded demo personas.
 * Refused in production, without WISE_HVAC_DEMO_MODE, or off localhost.
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production' || process.env.WISE_HVAC_DEMO_MODE !== 'true') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  const url = new URL(request.url);
  if (!isLocalDemoHost(url.hostname)) {
    return NextResponse.json({ error: 'Localhost only' }, { status: 403 });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'JWT_SECRET is not set on the demo app' }, { status: 500 });
  }

  const persona = url.searchParams.get('persona');
  const userId = resolveDemoPersonaUserId(persona);
  if (!userId) {
    return NextResponse.json({ error: 'Invalid persona' }, { status: 400 });
  }

  const redirect = sanitizeDemoRedirect(url.searchParams.get('redirect'));
  const email =
    persona === 'tech' ? 'demo-tech@example.invalid' : 'demo-owner@example.invalid';
  const accessToken = mintHs256Jwt(secret, userId, email);
  const displayName = persona === 'tech' ? 'DEMO Technician' : 'DEMO Owner';

  const response = NextResponse.redirect(new URL(`/wise-hvac-demo${redirect}`, request.url));
  response.cookies.set('wise2_access_token', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  response.cookies.set(
    'wise2_user',
    JSON.stringify({
      id: userId,
      email,
      name: displayName,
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