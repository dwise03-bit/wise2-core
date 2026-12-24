'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';

type Props = {
  jobId: string;
  locationId: string;
  disabled?: boolean;
};

export function JobEquipmentForm({ jobId, locationId, disabled }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const equipment = await suiteJson<{ id: string }>(`locations/${locationId}/equipment`, {
        method: 'POST',
        body: {
          equipmentType: 'ac_condenser',
          manufacturer: String(form.get('manufacturer') || 'DEMO Cool'),
          model: String(form.get('model') || 'E2E-3T'),
          serial: String(form.get('serial') || `SN-${Date.now()}`),
          refrigerant: 'R_410A',
          meteringDevice: 'txv',
          nominalTons: 3,
          oemTargetSubcoolF: 10,
          oemTargetSuperheatF: 10,
        },
      });
      await suiteJson(`jobs/${jobId}`, {
        method: 'PATCH',
        body: { equipmentId: equipment.id },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add equipment');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
      <p className="text-xs font-medium text-amber-100">No equipment on this job yet — add condenser info for readings.</p>
      {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label className="text-xs text-slate-400">
          Manufacturer
          <input name="manufacturer" defaultValue="DEMO Cool" className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white" />
        </label>
        <label className="text-xs text-slate-400">
          Model
          <input name="model" defaultValue="E2E-3T" className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white" />
        </label>
        <label className="text-xs text-slate-400">
          Serial
          <input name="serial" defaultValue={`E2E-${Date.now()}`} className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white" />
        </label>
      </div>
      <button
        type="submit"
        disabled={disabled || pending}
        className="mt-3 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Add equipment & attach to job'}
      </button>
    </form>
  );
}