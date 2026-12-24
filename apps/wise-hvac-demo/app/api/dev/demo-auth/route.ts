import { NextResponse } from 'next/server';
import { runDemoAuthGet } from '@/lib/demo-auth-get';

/**
 * Local DEMO only: sets auth cookies for seeded demo personas.
 * Refused in production, without WISE_HVAC_DEMO_MODE, or off localhost.
 */
export async function GET(request: Request) {
  const result = runDemoAuthGet(request);

  if (result.kind === 'json') {
    return NextResponse.json(result.body, { status: result.status });
  }

  const response = NextResponse.redirect(result.location);
  for (const cookie of result.cookies) {
    response.cookies.set(cookie.name, cookie.value, {
      httpOnly: cookie.httpOnly,
      sameSite: 'lax',
      path: '/',
      maxAge: cookie.maxAge,
    });
  }
  return response;
}