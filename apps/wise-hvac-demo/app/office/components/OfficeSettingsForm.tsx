'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';

export type OfficeSettingsValues = {
  displayName?: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  licenseNumber?: string | null;
  taxRateBps?: number;
  paymentTermsText?: string | null;
  timeZone?: string | null;
};

type Props = {
  initial: OfficeSettingsValues;
  canEdit: boolean;
};

const fieldClass =
  'mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white';

export function OfficeSettingsForm({ initial, canEdit }: Props) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.displayName ?? '');
  const [address, setAddress] = useState(initial.address ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [email, setEmail] = useState(initial.email ?? '');
  const [licenseNumber, setLicenseNumber] = useState(initial.licenseNumber ?? '');
  const [taxPercent, setTaxPercent] = useState(() =>
    typeof initial.taxRateBps === 'number' ? (initial.taxRateBps / 100).toFixed(2) : '0',
  );
  const [paymentTermsText, setPaymentTermsText] = useState(initial.paymentTermsText ?? '');
  const [timeZone, setTimeZone] = useState(initial.timeZone ?? 'America/New_York');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!canEdit) {
    return (
      <p className="mt-4 text-sm text-slate-500">
        Only company owners or admins can edit settings. Sign in with an owner account to make changes.
      </p>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const taxRateBps = Math.round(Number(taxPercent) * 100);
    if (!Number.isFinite(taxRateBps) || taxRateBps < 0 || taxRateBps > 100_000) {
      setError('Tax rate must be between 0% and 1000%.');
      return;
    }
    setPending(true);
    try {
      await suiteJson('settings', {
        method: 'PATCH',
        body: {
          displayName: displayName.trim() || undefined,
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          licenseNumber: licenseNumber.trim() || undefined,
          taxRateBps,
          paymentTermsText: paymentTermsText.trim() || undefined,
          timeZone: timeZone.trim() || undefined,
        },
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="wise-panel mt-6 space-y-4 p-6">
      <h3 className="text-sm font-semibold text-white">Edit company profile</h3>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {saved ? <p className="text-sm text-emerald-300">Settings saved.</p> : null}
      <label className="block text-sm text-slate-400">
        Display name
        <input className={fieldClass} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Phone
        <input className={fieldClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Company email (on invoices and quotes when set)
        <input
          type="email"
          className={fieldClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="block text-sm text-slate-400">
        License number (on documents when set)
        <input className={fieldClass} value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Address
        <textarea className={`${fieldClass} min-h-[72px]`} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-slate-400">
          Tax rate (%)
          <input
            type="number"
            step="0.01"
            min="0"
            className={fieldClass}
            value={taxPercent}
            onChange={(e) => setTaxPercent(e.target.value)}
          />
        </label>
        <label className="block text-sm text-slate-400">
          Time zone (IANA)
          <input className={fieldClass} value={timeZone} onChange={(e) => setTimeZone(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm text-slate-400">
        Payment terms
        <textarea
          className={`${fieldClass} min-h-[80px]`}
          value={paymentTermsText}
          onChange={(e) => setPaymentTermsText(e.target.value)}
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}