'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { suiteJson } from '@/lib/suite-api';
import { canvasHasInk, typedSignatureDataUrl } from '@/lib/signature-capture';
import { formatDateTimeInTimeZone } from '@/lib/office-format';
import { FieldHeader } from './FieldChrome';

type QuoteOption = {
  id: string;
  position: number;
  name: string;
  totalCents: number;
  lines?: { description: string; quantity: number; lineTotalCents: number }[];
};

type HvacQuote = {
  id: string;
  status: string;
  options: QuoteOption[];
  approval?: {
    optionId: string;
    signerName: string;
    signedAt: string;
  } | null;
};

type JobDetail = {
  id: string;
  quotes?: HvacQuote[];
};

const tinyDefaultLine = {
  description: 'Diagnostic repair (labor + parts)',
  quantity: 1,
  unitPriceCents: 15000,
  taxable: true,
};

function formatMoney(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function QuoteApprovalPane({
  jobId,
  jobNumber,
  companyTimeZone = 'America/New_York',
}: {
  jobId: string;
  jobNumber?: number | null;
  companyTimeZone?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [quote, setQuote] = useState<HvacQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [optionId, setOptionId] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signatureMode, setSignatureMode] = useState<'draw' | 'typed'>('draw');
  const [lastApproval, setLastApproval] = useState<{
    signerName: string;
    signedAt: string;
    optionName: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError('');
    try {
      const job = await suiteJson<JobDetail>(`jobs/${encodeURIComponent(jobId)}`);
      let active = job.quotes?.[0] ?? null;
      if (!active) {
        active = await suiteJson<HvacQuote>('quotes', {
          method: 'POST',
          body: { jobId },
        });
        await suiteJson(`quotes/${active.id}/options`, {
          method: 'POST',
          body: { position: 1, name: 'Recommended repair', lines: [tinyDefaultLine] },
        });
        const refreshed = await suiteJson<JobDetail>(`jobs/${encodeURIComponent(jobId)}`);
        active = refreshed.quotes?.[0] ?? active;
      }
      setQuote(active);
      if (active?.approval) {
        const chosen = active.options.find((o) => o.id === active.approval?.optionId);
        setLastApproval({
          signerName: active.approval.signerName,
          signedAt: active.approval.signedAt,
          optionName: chosen?.name ?? 'Approved option',
        });
        setOptionId(active.approval.optionId);
      } else {
        setLastApproval(null);
        setOptionId('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load quote.');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  const present = async () => {
    if (!quote) return;
    setBusy(true);
    setError('');
    try {
      await suiteJson(`quotes/${quote.id}/present`, { method: 'POST', body: {} });
      setMessage('Quote presented to customer.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Present failed.');
    } finally {
      setBusy(false);
    }
  };

  const canvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const startDraw = (x: number, y: number) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawing.current = true;
    ctx.strokeStyle = '#050607';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (x: number, y: number) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const approve = async () => {
    if (!quote || !optionId) {
      setError('Choose an option.');
      return;
    }
    if (!signerName.trim()) {
      setError('Customer printed name is required.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const signaturePng =
      signatureMode === 'typed'
        ? typedSignatureDataUrl(signerName.trim())
        : canvas.toDataURL('image/png');
    if (signatureMode === 'draw' && !canvasHasInk(canvas)) {
      setError('Customer must sign on the canvas.');
      return;
    }
    const chosen = quote.options.find((o) => o.id === optionId);
    setBusy(true);
    setError('');
    try {
      const result = await suiteJson<{ signerName: string; signedAt: string }>(
        `quotes/${quote.id}/approve`,
        {
          method: 'POST',
          body: {
            optionId,
            decision: 'APPROVED',
            signerName: signerName.trim(),
            signaturePng,
          },
        },
      );
      setLastApproval({
        signerName: result.signerName,
        signedAt: result.signedAt,
        optionName: chosen?.name ?? 'Selected option',
      });
      setMessage('Customer approval recorded.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!jobId) {
    return <p className="text-sm text-slate-400">Select a work order first.</p>;
  }

  return (
    <div className="space-y-4">
      <FieldHeader
        title="QUOTE"
        subtitle="CUSTOMER APPROVAL"
        badgeLabel="JOB"
        badgeValue={jobNumber != null ? `#${jobNumber}` : '—'}
      />
      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading quote…
        </p>
      ) : null}
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      {message ? <p className="text-sm text-cyan-300">{message}</p> : null}
      {quote ? (
        <>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Status: {quote.status === 'APPROVED' ? 'Approved' : quote.status}
          </p>
          {quote.status === 'APPROVED' && lastApproval ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-950/40 p-3 text-sm text-emerald-100">
              Customer approved <strong>{lastApproval.optionName}</strong> — signed by{' '}
              {lastApproval.signerName} on{' '}
              {formatDateTimeInTimeZone(lastApproval.signedAt, companyTimeZone)}.
            </p>
          ) : null}
          <div className="space-y-2">
            {quote.options.map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 rounded-lg border border-slate-700/80 bg-slate-900/60 p-3 ${
                  quote.status === 'APPROVED' ? 'cursor-default opacity-90' : 'cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="quote-option"
                  checked={optionId === opt.id || quote.approval?.optionId === opt.id}
                  onChange={() => setOptionId(opt.id)}
                  disabled={quote.status === 'APPROVED'}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium text-white">{opt.name}</span>
                  <span className="block text-sm text-cyan-300">{formatMoney(opt.totalCents)}</span>
                </span>
              </label>
            ))}
          </div>
          {quote.status !== 'APPROVED' ? (
            <button
              type="button"
              className="imp-primary-btn w-full"
              disabled={busy}
              onClick={() => void present()}
            >
              Present options
            </button>
          ) : null}
          {quote.status !== 'APPROVED' ? (
            <div className="space-y-2">
              <label className="block text-xs text-slate-400">
                Customer printed name
                <input
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                />
              </label>
              <div className="flex gap-3 text-xs">
                <button
                  type="button"
                  className={signatureMode === 'draw' ? 'text-cyan-300' : 'text-slate-500'}
                  onClick={() => setSignatureMode('draw')}
                >
                  Draw signature
                </button>
                <button
                  type="button"
                  className={signatureMode === 'typed' ? 'text-cyan-300' : 'text-slate-500'}
                  onClick={() => setSignatureMode('typed')}
                >
                  Type name
                </button>
              </div>
              {signatureMode === 'draw' ? (
                <>
                  <canvas
                    ref={canvasRef}
                    width={320}
                    height={120}
                    className="w-full touch-none rounded border border-slate-600 bg-white"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const p = canvasPoint(e);
                      startDraw(p.x, p.y);
                    }}
                    onPointerMove={(e) => {
                      const p = canvasPoint(e);
                      moveDraw(p.x, p.y);
                    }}
                    onPointerUp={() => {
                      drawing.current = false;
                    }}
                  />
                  <p className="text-xs text-slate-500">Sign above to approve the selected option.</p>
                </>
              ) : (
                <p className="text-xs text-slate-500">The printed name will be stored as the signature.</p>
              )}
              <button
                type="button"
                className="imp-primary-btn w-full"
                disabled={busy}
                onClick={() => void approve()}
              >
                Capture approval
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}