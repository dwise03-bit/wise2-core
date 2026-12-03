import { NextResponse } from 'next/server';

// Sales Academy is internal-only and intentionally unpublished: every subroute returns 404.
const notFound = () => new NextResponse('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

export const GET = notFound;
export const HEAD = notFound;
export const POST = notFound;
