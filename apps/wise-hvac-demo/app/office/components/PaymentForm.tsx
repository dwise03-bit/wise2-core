'use client';

import { useEffect, useState } from 'react';
import { formatMoney } from '@/lib/office-format';
import { formatDatetimeLocalInTimeZone } from '@/lib/office-datetime';

type Props = {
  invoiceId: string;
  invoiceNumber?: number;
  companyTimeZone?: string;
  totalCents?: number;
  paidCents?: number;
  disabled?: boolean;
  onSubmit: (body: {
    amountCents: number;
    method: string;
    reference?: string;
    receivedAt: string;
  }) => Promise<void>;
};

const METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHECK', label: 'Check' },
  { value: 'CARD_EXTERNAL', label: 'Card (external)' },
  { value: 'OTHER', label: 'Other' },
] as const;

export function PaymentForm({
  invoiceId,
  invoiceNumber,
  companyTimeZone = 'America/New_York',
  totalCents = 0,
  paidCents = 0,
  disabled,
  onSubmit,
}: Props) {
  const balance = Math.max(0, totalCents - paidCents);
  const [amountDollars, setAmountDollars] = useState(() => (balance / 100).toFixed(2));

  useEffect(() => {
    setAmountDollars((balance / 100).toFixed(2));
  }, [balance]);
  const [method, setMethod] = useState<(typeof METHODS)[number]['value']>('CASH');
  const [reference, setReference] = useState('');
  const [receivedAt, setReceivedAt] = useState(() =>
    formatDatetimeLocalInTimeZone(new Date(), companyTimeZone),
  );
  const [busy, setBusy] = useState(false);

  if (balance <= 0) return null;

  return (
    <form
      className="mt-4 space-y-3 border-t border-white/10 pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const cents = Math.round(Number(amountDollars) * 100);
        if (!Number.isFinite(cents) || cents < 1) return;
        setBusy(true);
        void onSubmit({
          amountCents: cents,
          method,
          reference: reference.trim() || undefined,
          receivedAt: new Date(receivedAt).toISOString(),
        }).finally(() => setBusy(false));
      }}
    >
      <p className="text-xs text-slate-500">
        Balance due on invoice #{invoiceNumber ?? '—'} —{' '}
        <strong className="text-slate-300">{formatMoney(balance)}</strong>
      </p>
      <label className="block text-xs text-slate-400">
        Amount (USD)
        <input
          type="number"
          step="0.01"
          min="0.01"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          value={amountDollars}
          onChange={(e) => setAmountDollars(e.target.value)}
          disabled={disabled || busy}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Method
        <select
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          value={method}
          onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number]['value'])}
          disabled={disabled || busy}
        >
          {METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-slate-400">
        Reference / check #
        <input
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          disabled={disabled || busy}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Received at
        <input
          type="datetime-local"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          value={receivedAt}
          onChange={(e) => setReceivedAt(e.target.value)}
          disabled={disabled || busy}
        />
      </label>
      <button
        type="submit"
        disabled={disabled || busy}
        className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        Record payment
      </button>
    </form>
  );
}