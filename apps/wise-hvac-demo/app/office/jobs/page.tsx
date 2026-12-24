import Link from 'next/link';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { formatWhen, personName } from '@/lib/office-format';
import { officeJobStatusLabel } from '@/lib/office-job-status-labels';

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

export default async function OfficeJobsPage() {
  let jobs: SuiteJob[] = [];
  let loadError: string | null = null;

  try {
    jobs = await suiteJsonServer<SuiteJob[]>('jobs');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load jobs.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Jobs</h2>
      <p className="mt-1 text-sm text-slate-400">All work orders for your tenant.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Job #</th>
                <th className="px-4 py-3 font-medium">Scheduled</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No jobs yet.{' '}
                    <Link href="/office/dispatch" className="text-cyan-200 hover:underline">
                      Create one on Dispatch
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <Link href={`/office/jobs/${job.id}`} className="font-medium text-cyan-200 hover:underline">
                        #{job.jobNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{formatWhen(job.scheduledStart)}</td>
                    <td className="px-4 py-3 text-slate-200">
                      {job.customer ? personName(job.customer) : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {[job.location?.address1, job.location?.city].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                        {officeJobStatusLabel(String(job.status ?? ''))}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}