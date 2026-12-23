'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { suiteFetch } from '@/lib/suite-api';

type ApprovalPayload = {
  quoteId: string;
  quoteNumber: number;
  status: string;
  options: {
    id: string;
    name: string;
    summary?: string | null;
    totalCents: number;
    lines?: { description: string; quantity: number; lineTotalCents: number }[];
  }[];
  customer?: { firstName?: string; lastName?: string };
  location?: { address1?: string; city?: string; state?: string };
  expiresAt: string;
};

function formatMoney(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export default function CustomerApprovalPage({ params }: { params: { token: string } }) {
  const { token } = params;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [data, setData] = useState<ApprovalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [optionId, setOptionId] = useState<string>('');
  const [signerName, setSignerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    suiteFetch(`public/approval/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('This approval link is invalid or expired.');
        return res.json() as Promise<ApprovalPayload>;
      })
      .then((payload) => {
        setData(payload);
        if (payload.options[0]) setOptionId(payload.options[0].id);
      })
      .catch((e: Error) => setError(e.message));
  }, [token]);

  const startDraw = useCallback((x: number, y: number) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawing.current = true;
    ctx.strokeStyle = '#050607';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
  }, []);

  const moveDraw = useCallback((x: number, y: number) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  }, []);

  const endDraw = useCallback(() => {
    drawing.current = false;
  }, []);

  const canvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const submit = async (decision: 'APPROVED' | 'DECLINED') => {
    if (!signerName.trim()) {
      setError('Enter your printed name.');
      return;
    }
  if (decision === 'APPROVED' && !optionId) {
      setError('Choose an option.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setSubmitting(true);
    setError(null);
    try {
      const res = await suiteFetch(`public/approval/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: {
          optionId: optionId || data?.options[0]?.id || '',
          decision,
          signerName: signerName.trim(),
          signaturePng: dataUrl,
        },
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(
          (payload as { message?: string }).message || 'Could not submit decision.',
        );
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !data) {
    return (
      <main className="mx-auto max-w-lg p-6 text-slate-100">
        <h1 className="text-xl font-semibold text-cyan-300">WISE² HVAC</h1>
        <p className="mt-4 text-rose-300">{error}</p>
      </main>
    );
  }

  if (!data) {
    return <main className="p-6 text-slate-400">Loading quote…</main>;
  }

  if (done) {
    return (
      <main className="mx-auto max-w-lg p-6 text-slate-100">
        <h1 className="text-xl font-semibold text-cyan-300">Thank you</h1>
        <p className="mt-2">Your decision for quote #{data.quoteNumber} was recorded.</p>
      </main>
    );
  }

  const customerLabel = data.customer
    ? `${data.customer.firstName ?? ''} ${data.customer.lastName ?? ''}`.trim()
    : 'Customer';

  return (
    <main className="mx-auto max-w-2xl p-4 pb-16 text-slate-100">
      <header className="border-b border-slate-700 pb-4">
        <p className="text-xs uppercase tracking-wide text-cyan-400">WISE² HVAC — customer approval</p>
        <h1 className="mt-1 text-2xl font-bold">Quote #{data.quoteNumber}</h1>
        <p className="text-sm text-slate-400">{customerLabel}</p>
        {data.location ? (
          <p className="text-sm text-slate-500">
            {[data.location.address1, data.location.city, data.location.state].filter(Boolean).join(', ')}
          </p>
        ) : null}
      </header>

      <section className="mt-6 space-y-4">
        {data.options.map((opt) => (
          <label
            key={opt.id}
            className={`block cursor-pointer rounded-lg border p-4 ${
              optionId === opt.id ? 'border-cyan-400 bg-slate-900' : 'border-slate-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="option"
                value={opt.id}
                checked={optionId === opt.id}
                onChange={() => setOptionId(opt.id)}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{opt.name}</span>
                  <span className="text-cyan-300">{formatMoney(opt.totalCents)}</span>
                </div>
                {opt.summary ? <p className="mt-1 text-sm text-slate-400">{opt.summary}</p> : null}
              </div>
            </div>
          </label>
        ))}
      </section>

      <section className="mt-8">
        <label className="block text-sm text-slate-300">
          Printed name
          <input
            className="mt-1 w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"
            value={signerName}
            onChange={(e) => setSignerName(e.target.value)}
            autoComplete="name"
          />
        </label>

        <p className="mt-6 text-sm text-slate-400">Sign below</p>
        <canvas
          ref={canvasRef}
          width={560}
          height={160}
          className="mt-2 w-full touch-none rounded border border-slate-600 bg-white"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = canvasPoint(e);
            startDraw(p.x, p.y);
          }}
          onPointerMove={(e) => {
            const p = canvasPoint(e);
            moveDraw(p.x, p.y);
          }}
          onPointerUp={endDraw}
          onPointerLeave={endDraw}
        />
        <button type="button" className="mt-2 text-sm text-slate-400 underline" onClick={clearSignature}>
          Clear signature
        </button>
      </section>

      {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={submitting}
          className="flex-1 rounded bg-cyan-500 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50"
          onClick={() => submit('APPROVED')}
        >
          Approve selected option
        </button>
        <button
          type="button"
          disabled={submitting}
          className="flex-1 rounded border border-slate-500 px-4 py-3 font-semibold"
          onClick={() => submit('DECLINED')}
        >
          Decline
        </button>
      </div>

      <p className="mt-6 text-xs text-slate-500">
        Guidance only. Follow the equipment data plate and manufacturer instructions. The technician makes the final call.
      </p>
    </main>
  );
}