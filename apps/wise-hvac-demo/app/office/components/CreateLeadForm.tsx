'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';

export function CreateLeadForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState('Office phone');
  const [summary, setSummary] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await suiteJson('leads', {
        method: 'POST',
        body: {
          source,
          summary: summary || undefined,
          firstName: firstName || undefined,
          lastName: lastName || undefined,
          phone: phone || undefined,
        },
      });
      setOpen(false);
      setSummary('');
      setFirstName('');
      setLastName('');
      setPhone('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create lead');
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        data-testid="create-lead-open"
        onClick={() => setOpen(true)}
        className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
      >
        New lead
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} data-testid="create-lead-form" className="wise-panel mt-4 space-y-3 p-5">
      <h3 className="text-sm font-semibold text-white">New fictional lead</h3>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
      <label className="block text-xs text-slate-400">
        Source
        <input
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          required
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-slate-400">
          First name
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400">
          Last name
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </label>
      </div>
      <label className="block text-xs text-slate-400">
        Phone
        <input
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Summary
        <textarea
          className="mt-1 min-h-[72px] w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Create lead'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full px-4 py-1.5 text-xs text-slate-300 hover:bg-white/10"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}