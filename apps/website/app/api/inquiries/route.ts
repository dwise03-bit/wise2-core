import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Self-hosted lead inbox for the WISE² Management site.
 * Every submission is appended as one JSON line to
 *   $WISE2_INBOX_DIR/inquiries-YYYY-MM.jsonl   (default: <app>/data/inbox)
 * on the WISE² server. No third-party form service is involved.
 * Read on the server with:  tail -n 20 data/inbox/inquiries-*.jsonl
 */

const KINDS = new Set(['access', 'apply', 'booking', 'campaign', 'commission']);
const MAX_FIELD = 4000;
const hits = new Map<string, { n: number; t: number }>();

function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 10 * 60_000) { hits.set(ip, { n: 1, t: now }); return false; }
  h.n += 1;
  return h.n > 8;
}

export async function POST(req: NextRequest) {
  const isForm = !(req.headers.get('content-type') || '').includes('application/json');
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();

  let data: Record<string, string> = {};
  try {
    if (isForm) {
      const fd = await req.formData();
      fd.forEach((v, k) => { if (typeof v === 'string') data[k] = data[k] ? `${data[k]}, ${v}` : v; });
    } else {
      data = await req.json();
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }

  const fail = (error: string, status = 400) => (isForm ? NextResponse.redirect(new URL(`${new URL(req.headers.get('referer') || '/', req.url).pathname}?error=1#form`, req.url), 303) : NextResponse.json({ ok: false, error }, { status }));

  if (data.company_website) return isForm ? NextResponse.redirect(new URL('/?sent=1', req.url), 303) : NextResponse.json({ ok: true, ref: 'W2-OK' });
  if (limited(ip)) return fail('Too many submissions. Email hello@wise2.net instead.', 429);
  if (!KINDS.has(data.kind)) return fail('Unknown form');
  if (!data.name || !data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail('Name and a valid email are required');

  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === 'company_website' || typeof v !== 'string') continue;
    clean[k.slice(0, 40)] = v.slice(0, MAX_FIELD);
  }

  const ref = `W2-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const record = { ref, at: new Date().toISOString(), ipHash: crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16), ua: (req.headers.get('user-agent') || '').slice(0, 200), ...clean };

  try {
    const dir = process.env.WISE2_INBOX_DIR || path.join(process.cwd(), 'data', 'inbox');
    await fs.mkdir(dir, { recursive: true });
    const month = record.at.slice(0, 7);
    await fs.appendFile(path.join(dir, `inquiries-${month}.jsonl`), JSON.stringify(record) + '\n', { mode: 0o600 });
  } catch (err) {
    console.error('[inquiries] write failed', err);
    return fail('Could not save. Email hello@wise2.net instead.', 500);
  }

  console.log('[inquiries] received', ref, clean.kind);
  if (isForm) {
    const back = req.headers.get('referer') || '/';
    const u = new URL(back, req.url);
    u.searchParams.set('sent', ref);
    return NextResponse.redirect(u, 303);
  }
  return NextResponse.json({ ok: true, ref });
}
