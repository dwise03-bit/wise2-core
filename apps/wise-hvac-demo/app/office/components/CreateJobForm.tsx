'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { suiteJson } from '@/lib/suite-api';

type CustomerOption = {
  id: string;
  label: string;
  locations: { id: string; label: string; equipmentId?: string }[];
};

type Props = {
  customers: CustomerOption[];
};

export function CreateJobForm({ customers }: Props) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const selected = customers.find((c) => c.id === customerId) ?? customers[0];
  const [locationId, setLocationId] = useState(selected?.locations[0]?.id ?? '');
  const [complaint, setComplaint] = useState('DEMO — Warm air from vents');
  const [scheduledStart, setScheduledStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setMinutes(0, 0, 0);
    d.setHours(9);
    return d.toISOString().slice(0, 16);
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function onCustomerChange(nextId: string) {
    setCustomerId(nextId);
    const next = customers.find((c) => c.id === nextId);
    setLocationId(next?.locations[0]?.id ?? '');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const equipmentId = selected?.locations.find((l) => l.id === locationId)?.equipmentId;
      const job = await suiteJson<{ id: string }>('jobs', {
        method: 'POST',
        body: {
          customerId,
          locationId,
          equipmentId: equipmentId || undefined,
          scheduledStart: new Date(scheduledStart).toISOString(),
          complaint,
          jobType: 'service',
          priority: 'NORMAL',
        },
      });
      router.push(`/office/jobs/${job.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create job');
    } finally {
      setPending(false);
    }
  }

  if (customers.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        DEMO — Add a customer in the suite seed before creating jobs.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="wise-panel mt-6 space-y-4 p-6">
      <h2 className="text-lg font-semibold text-white">Create job (minimal)</h2>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <label className="block text-sm text-slate-300">
        Customer
        <select
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white"
          value={customerId}
          onChange={(e) => onCustomerChange(e.target.value)}
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-slate-300">
        Service location
        <select
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white"
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
        >
          {(selected?.locations ?? []).map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-slate-300">
        Scheduled start
        <input
          type="datetime-local"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white"
          value={scheduledStart}
          onChange={(e) => setScheduledStart(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm text-slate-300">
        Complaint
        <textarea
          className="mt-1 min-h-[80px] w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white"
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          required
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Create DEMO job'}
      </button>
    </form>
  );
}