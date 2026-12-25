import { NextRequest, NextResponse } from 'next/server';
import { clearAuthCookies, getHvacAppUrl } from '@/lib/oauth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const signinUrl = getHvacAppUrl('/signin');
  const accept = request.headers.get('accept') || '';
  const response = accept.includes('application/json')
    ? NextResponse.json({ ok: true, redirectTo: signinUrl })
    : NextResponse.redirect(signinUrl, 303);
  clearAuthCookies(response);
  return response;
}
