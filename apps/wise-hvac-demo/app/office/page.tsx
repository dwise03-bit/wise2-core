import Link from 'next/link';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { CreateJobForm } from './components/CreateJobForm';

export const dynamic = 'force-dynamic';

type SuiteJob = {
  id: string;
  jobNumber: number;
  status: string;
  scheduledStart: string;
  complaint: string;
  customer?: { firstName?: string; lastName?: string };
  location?: { city?: string; address1?: string };
};

type SuiteCustomer = {
  id: string;
  firstName?: string;
  lastName?: string;
  companyName?: string | null;
  locations?: {
    id: string;
    address1?: string;
    city?: string;
    equipment?: { id: string }[];
  }[];
};

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function OfficeSchedulePage() {
  let jobs: SuiteJob[] = [];
  let customers: SuiteCustomer[] = [];
  let loadError: string | null = null;

  try {
    jobs = await suiteJsonServer<SuiteJob[]>('jobs');
    const summaries = await suiteJsonServer<{ id: string }[]>('customers');
    customers = await Promise.all(
      summaries.slice(0, 25).map((row) => suiteJsonServer<SuiteCustomer>(`customers/${row.id}`)),
    );
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load schedule.';
  }

  const customerOptions = customers.map((customer) => {
    const name =
      [customer.firstName, customer.lastName].filter(Boolean).join(' ') ||
      customer.companyName ||
      'DEMO customer';
    return {
      id: customer.id,
      label: name,
      locations: (customer.locations ?? []).map((loc) => ({
        id: loc.id,
        label: [loc.address1, loc.city].filter(Boolean).join(', ') || 'DEMO location',
        equipmentId: loc.equipment?.[0]?.id,
      })),
    };
  });

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Schedule</h2>
          <p className="text-sm text-slate-400">Upcoming DEMO work orders from hvac-suite.</p>
        </div>
        <p className="text-xs uppercase tracking-wider text-amber-200/80">Simulated data</p>
      </div>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Job #</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Complaint</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    DEMO — No jobs yet. Create one below.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => {
                  const customerName = job.customer
                    ? `${job.customer.firstName ?? ''} ${job.customer.lastName ?? ''}`.trim()
                    : 'DEMO';
                  return (
                    <tr key={job.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <Link href={`/office/jobs/${job.id}`} className="text-cyan-200 hover:underline">
                          #{job.jobNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{formatWhen(job.scheduledStart)}</td>
                      <td className="px-4 py-3 text-slate-200">{customerName || 'DEMO'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                          {job.status}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-400">{job.complaint}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      <CreateJobForm customers={customerOptions.filter((c) => c.locations.length > 0)} />
    </div>
  );
}