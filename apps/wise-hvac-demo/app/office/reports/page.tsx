import Link from 'next/link';
import { SuiteApiError } from '@/lib/suite-api-server';
import { fetchJobsStub, fetchReportsForJobs } from '@/lib/office-suite-lists';
import { formatWhen } from '@/lib/office-format';

export const dynamic = 'force-dynamic';

export default async function OfficeReportsPage() {
  let loadError: string | null = null;
  let reports: Awaited<ReturnType<typeof fetchReportsForJobs>> = [];

  try {
    const jobs = await fetchJobsStub();
    reports = await fetchReportsForJobs(jobs);
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load reports.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Reports</h2>
      <p className="mt-1 text-sm text-slate-400">Service report drafts and finalized packages.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Job</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                    No reports saved yet.
                  </td>
                </tr>
              ) : (
                reports.map((row) => (
                  <tr key={row.jobId} className="border-b border-white/5">
                    <td className="px-4 py-3">
                      <Link href={`/office/jobs/${row.jobId}`} className="text-cyan-200 hover:underline">
                        #{row.jobNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{row.status ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{formatWhen(row.finalizedAt)}</td>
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