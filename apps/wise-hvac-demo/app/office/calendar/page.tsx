import Link from 'next/link';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { formatWhen, personName } from '@/lib/office-format';

export const dynamic = 'force-dynamic';

type SuiteJob = {
  id: string;
  jobNumber: number;
  status: string;
  scheduledStart: string;
  scheduledEnd?: string | null;
  complaint: string;
  customer?: { firstName?: string; lastName?: string };
};

function startOfWeek(d: Date) {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(d: Date, days: number) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export default async function OfficeCalendarPage() {
  let jobs: SuiteJob[] = [];
  let loadError: string | null = null;

  try {
    const all = await suiteJsonServer<SuiteJob[]>('jobs');
    jobs = all.filter((job) => job.status !== 'CANCELLED');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load calendar.';
  }

  const weekStart = startOfWeek(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const buckets = days.map((day) => {
    const key = day.toDateString();
    const items = jobs.filter((job) => {
      const when = new Date(job.scheduledStart);
      return when.toDateString() === key;
    });
    return { day, items };
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Calendar</h2>
      <p className="mt-1 text-sm text-slate-400">Week view — jobs scheduled this week.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="mt-6 grid gap-3 lg:grid-cols-7">
          {buckets.map(({ day, items }) => (
            <div key={day.toISOString()} className="wise-panel flex min-h-[140px] flex-col p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {day.toLocaleDateString('en-US', { weekday: 'short' })}
              </p>
              <p className="text-sm font-medium text-white">
                {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
              <ul className="mt-2 flex-1 space-y-2">
                {items.length === 0 ? (
                  <li className="text-xs text-slate-500">—</li>
                ) : (
                  items.map((job) => (
                    <li key={job.id}>
                      <Link
                        href={`/office/jobs/${job.id}`}
                        className="block rounded-lg bg-white/5 p-2 text-xs hover:bg-white/10"
                      >
                        <span className="font-medium text-cyan-200">#{job.jobNumber}</span>
                        <span className="mt-0.5 block text-slate-400">
                          {formatWhen(job.scheduledStart).split(', ').pop()}
                        </span>
                        <span className="block truncate text-slate-300">
                          {job.customer ? personName(job.customer) : '—'}
                        </span>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}