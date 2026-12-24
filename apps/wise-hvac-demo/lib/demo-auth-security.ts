import { createHmac } from 'crypto';
import { HVAC_DEMO_PERSONAS, type HvacDemoPersona } from './hvac-demo-constants.ts';

/** Gate for GET /api/dev/demo-auth (never enabled in production). */
export function isDemoAuthRouteEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  return process.env.WISE_HVAC_DEMO_MODE === 'true';
}

const ALLOWED_REDIRECT = /^\/(office|field-tech)(\/[a-zA-Z0-9/_-]*)?$/;

export function isLocalDemoHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

export function sanitizeDemoRedirect(redirect: string | null | undefined): string {
  const value = (redirect ?? '/office').split('?')[0];
  if (!ALLOWED_REDIRECT.test(value)) {
    return '/office';
  }
  return value;
}

export function resolveDemoPersonaUserId(
  persona: string | null | undefined,
): string | null {
  const key = (persona ?? 'owner') as HvacDemoPersona;
  if (key in HVAC_DEMO_PERSONAS) {
    return HVAC_DEMO_PERSONAS[key];
  }
  return null;
}

export function mintHs256Jwt(secret: string, sub: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub,
      email,
      iat: Math.floor(Date.now() / 1000),
    }),
  ).toString('base64url');
  const data = `${header}.${payload}`;
  const sig = createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}