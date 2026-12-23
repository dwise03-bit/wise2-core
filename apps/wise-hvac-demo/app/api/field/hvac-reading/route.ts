import { NextRequest, NextResponse } from 'next/server';
import type { Measurement } from '@/lib/measurements';
import { postSuiteReadingSet, type SuiteReadingKind } from '@/lib/suite-readings-server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (process.env.WISE_HVAC_DEMO_MODE === 'true') {
    return NextResponse.json({ saved: false, reason: 'demo_mode_local_only' });
  }

  const payload = (await request.json().catch(() => null)) as {
    jobId?: string;
    kind?: SuiteReadingKind;
    mode?: 'COOLING' | 'HEATING';
    snapshot?: Record<string, Measurement>;
  } | null;

  if (!payload?.jobId || !payload.kind || !payload.snapshot) {
    return NextResponse.json({ error: 'jobId, kind, and snapshot required' }, { status: 400 });
  }

  const result = await postSuiteReadingSet(
    payload.jobId,
    payload.kind,
    payload.snapshot,
    payload.mode ?? 'COOLING',
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? 'save_failed' }, { status: result.status });
  }

  return NextResponse.json(result.body, { status: 201 });
}