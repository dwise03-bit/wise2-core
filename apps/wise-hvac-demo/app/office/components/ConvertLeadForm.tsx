'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';

type TeamMember = { userId: string; displayName: string };

type Props = {
  leadId: string;
  defaultPhone?: string;
  defaultFirst?: string;
  defaultLast?: string;
};

export function ConvertLeadForm({ leadId, defaultPhone, defaultFirst, defaultLast }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(defaultPhone ?? '');
  const [firstName, setFirstName] = useState(defaultFirst ?? '');
  const [lastName, setLastName] = useState(defaultLast ?? '');
  const [complaint, setComplaint] = useState('');
  const [scheduledStart, setScheduledStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [assignedUserId, setAssignedUserId] = useState('');
  const [address1, setAddress1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('FL');
  const [postalCode, setPostalCode] = useState('');
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduleNote, setScheduleNote] = useState<string | null>(null);

  useEffect(() => {
    suiteJson<TeamMember[]>('team/members')
      .then((members) => {
        setTeam(members);
        const tech = members.find((m) => m.displayName.toLowerCase().includes('technician'));
        if (tech) setAssignedUserId(tech.userId);
      })
      .catch(() => setTeam([]));
  }, []);

  async function runConvert(acknowledgeScheduleConflict: boolean) {
    setError(null);
    setPending(true);
    try {
      const body: Record<string, unknown> = {
        phone: phone || undefined,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        complaint: complaint || undefined,
        scheduledStart: scheduledStart ? new Date(scheduledStart).toISOString() : undefined,
        assignedUserId: assignedUserId || undefined,
        address1: address1.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
      };
      if (acknowledgeScheduleConflict) {
        body.acknowledgeScheduleConflict = true;
      }
      const result = await suiteJson<{ job?: { id: string }; scheduleWarning?: string | null }>(
        `leads/${leadId}/convert`,
        { method: 'POST', body },
      );
      if (result.scheduleWarning) setScheduleNote(result.scheduleWarning);
      setOpen(false);
      if (result.job?.id) {
        router.push(`/office/jobs/${result.job.id}`);
      } else {
        router.push('/office/jobs');
      }
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Convert failed';
      if (message.includes('acknowledgeScheduleConflict')) {
        const ok = window.confirm(
          'This technician already has another job near this time. Schedule anyway?',
        );
        if (ok) {
          setScheduleNote('User acknowledged overlapping schedule.');
          setPending(false);
          return runConvert(true);
        }
      }
      setError(message);
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await runConvert(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full bg-cyan-500/90 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
      >
        Convert to job
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 rounded-xl border border-white/10 bg-black/30 p-3">
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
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
      <p className="text-xs font-medium text-slate-300">Service address</p>
      <label className="block text-xs text-slate-400">
        Street
        <input
          required
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={address1}
          onChange={(e) => setAddress1(e.target.value)}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs text-slate-400">
          City
          <input
            required
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400">
          State
          <input
            required
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
            value={state}
            onChange={(e) => setState(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400">
          ZIP
          <input
            required
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
          />
        </label>
      </div>
      <label className="block text-xs text-slate-400">
        Phone (required if missing on lead)
        <input
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Assigned technician
        <select
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={assignedUserId}
          onChange={(e) => setAssignedUserId(e.target.value)}
        >
          <option value="">Select technician</option>
          {team.map((member) => (
            <option key={member.userId} value={member.userId}>
              {member.displayName}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-slate-400">
        Scheduled start
        <input
          type="datetime-local"
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={scheduledStart}
          onChange={(e) => setScheduledStart(e.target.value)}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Complaint
        <textarea
          className="mt-1 min-h-[60px] w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
        >
          {pending ? 'Converting…' : 'Create customer & job'}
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