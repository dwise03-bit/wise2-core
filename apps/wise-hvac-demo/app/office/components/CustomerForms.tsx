'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';

const inputClass =
  'mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white';

export function CreateCustomerForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const customer = await suiteJson<{ id: string }>('customers', {
        method: 'POST',
        body: { firstName, lastName, phone, email: email || undefined },
      });
      router.push(`/office/customers/${customer.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create customer');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="wise-panel mt-6 space-y-3 p-6">
      <h3 className="text-lg font-semibold text-white">New customer</h3>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-slate-400">
          First name
          <input className={inputClass} required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </label>
        <label className="text-sm text-slate-400">
          Last name
          <input className={inputClass} required value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm text-slate-400">
        Phone
        <input className={inputClass} required value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Email
        <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Create customer'}
      </button>
    </form>
  );
}

type CustomerFields = {
  firstName?: string;
  lastName?: string;
  companyName?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
};

export function EditCustomerForm({ customerId, initial }: { customerId: string; initial: CustomerFields }) {
  const router = useRouter();
  const [firstName, setFirstName] = useState(initial.firstName ?? '');
  const [lastName, setLastName] = useState(initial.lastName ?? '');
  const [companyName, setCompanyName] = useState(initial.companyName ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [email, setEmail] = useState(initial.email ?? '');
  const [notes, setNotes] = useState(initial.notes ?? '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      await suiteJson(`customers/${customerId}`, {
        method: 'PATCH',
        body: {
          firstName,
          lastName,
          companyName: companyName || undefined,
          phone,
          email: email || undefined,
          notes: notes || undefined,
        },
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="wise-panel mt-6 space-y-3 p-6">
      <h3 className="text-lg font-semibold text-white">Edit customer</h3>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {saved ? <p className="text-sm text-emerald-300">Saved.</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-slate-400">
          First name
          <input className={inputClass} required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </label>
        <label className="text-sm text-slate-400">
          Last name
          <input className={inputClass} required value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm text-slate-400">
        Company
        <input className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Phone
        <input className={inputClass} required value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Email
        <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-400">
        Notes
        <textarea className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}

export function CreateLocationForm({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [address1, setAddress1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [accessNotes, setAccessNotes] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await suiteJson(`customers/${customerId}/locations`, {
        method: 'POST',
        body: { address1, city, state, postalCode, accessNotes: accessNotes || undefined },
      });
      setAddress1('');
      setCity('');
      setState('');
      setPostalCode('');
      setAccessNotes('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add location');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-xl border border-dashed border-white/15 p-4">
      <p className="text-sm font-medium text-slate-300">Add service location</p>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
      <input
        className={inputClass}
        placeholder="Street address"
        required
        value={address1}
        onChange={(e) => setAddress1(e.target.value)}
      />
      <div className="grid gap-2 sm:grid-cols-3">
        <input className={inputClass} placeholder="City" required value={city} onChange={(e) => setCity(e.target.value)} />
        <input className={inputClass} placeholder="State" required value={state} onChange={(e) => setState(e.target.value)} />
        <input
          className={inputClass}
          placeholder="ZIP"
          required
          value={postalCode}
          onChange={(e) => setPostalCode(e.target.value)}
        />
      </div>
      <textarea
        className={inputClass}
        placeholder="Access notes (optional)"
        value={accessNotes}
        onChange={(e) => setAccessNotes(e.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-60"
      >
        {pending ? 'Adding…' : 'Add location'}
      </button>
    </form>
  );
}

export function CreateEquipmentForm({ locationId }: { locationId: string }) {
  const router = useRouter();
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [serial, setSerial] = useState('');
  const [refrigerant, setRefrigerant] = useState('R410A');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await suiteJson(`locations/${locationId}/equipment`, {
        method: 'POST',
        body: {
          equipmentType: 'SPLIT_AC',
          manufacturer,
          model,
          serial,
          refrigerant,
        },
      });
      setManufacturer('');
      setModel('');
      setSerial('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add equipment');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 rounded-lg bg-black/20 p-3">
      <p className="text-xs font-medium text-slate-400">Add equipment</p>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
      <input
        className={inputClass}
        placeholder="Manufacturer"
        required
        value={manufacturer}
        onChange={(e) => setManufacturer(e.target.value)}
      />
      <input className={inputClass} placeholder="Model" required value={model} onChange={(e) => setModel(e.target.value)} />
      <input className={inputClass} placeholder="Serial" required value={serial} onChange={(e) => setSerial(e.target.value)} />
      <select
        className={inputClass}
        value={refrigerant}
        onChange={(e) => setRefrigerant(e.target.value)}
      >
        <option value="R410A">R-410A</option>
        <option value="R22">R-22</option>
        <option value="R454B">R-454B</option>
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-cyan-500/80 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Add equipment'}
      </button>
    </form>
  );
}