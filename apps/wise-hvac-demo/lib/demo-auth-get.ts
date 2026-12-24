import { randomBytes } from 'crypto';
import {
  isDemoAuthRouteEnabled,
  isLocalDemoHost,
  mintHs256Jwt,
  resolveDemoPersonaUserId,
  sanitizeDemoRedirect,
} from './demo-auth-security.ts';

export type DemoAuthCookie = {
  name: string;
  value: string;
  httpOnly: boolean;
  maxAge: number;
};

export type DemoAuthGetResult =
  | { kind: 'json'; status: number; body: Record<string, string> }
  | { kind: 'redirect'; status: number; location: string; cookies: DemoAuthCookie[] };

/**
 * Core logic for GET /api/dev/demo-auth (testable without Next.js).
 */
export function runDemoAuthGet(request: Request): DemoAuthGetResult {
  if (!isDemoAuthRouteEnabled()) {
    return { kind: 'json', status: 404, body: { error: 'Not available' } };
  }

  const url = new URL(request.url);
  if (!isLocalDemoHost(url.hostname)) {
    return { kind: 'json', status: 403, body: { error: 'Localhost only' } };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return {
      kind: 'json',
      status: 500,
      body: { error: 'JWT_SECRET is not set on the demo app' },
    };
  }

  const persona = url.searchParams.get('persona');
  const userId = resolveDemoPersonaUserId(persona);
  if (!userId) {
    return { kind: 'json', status: 400, body: { error: 'Invalid persona' } };
  }

  const redirect = sanitizeDemoRedirect(url.searchParams.get('redirect'));
  const email =
    persona === 'tech' ? 'demo-tech@example.invalid' : 'demo-owner@example.invalid';
  const accessToken = mintHs256Jwt(secret, userId, email);
  const displayName = persona === 'tech' ? 'DEMO Technician' : 'DEMO Owner';
  const location = new URL(`/wise-hvac-demo${redirect}`, request.url).toString();

  return {
    kind: 'redirect',
    status: 307,
    location,
    cookies: [
      {
        name: 'wise2_access_token',
        value: accessToken,
        httpOnly: true,
        maxAge: 60 * 60 * 8,
      },
      {
        name: 'wise2_user',
        value: JSON.stringify({ id: userId, email, name: displayName }),
        httpOnly: false,
        maxAge: 60 * 60 * 8,
      },
      {
        name: 'wise2_demo_csrf',
        value: randomBytes(16).toString('hex'),
        httpOnly: true,
        maxAge: 60,
      },
    ],
  };
}