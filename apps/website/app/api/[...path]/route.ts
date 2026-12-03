import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  await params;
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
