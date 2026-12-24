import Link from 'next/link';
import { SuiteApiError } from '@/lib/suite-api-server';
import { fetchJobsStub, fetchQuotesForJobs } from '@/lib/office-suite-lists';

export const dynamic = 'force-dynamic';

export default async function OfficeEstimatesPage() {
  let loadError: string | null = null;
  let quotes: Awaited<ReturnType<typeof fetchQuotesForJobs>> = [];

  try {
    const jobs = await fetchJobsStub();
    quotes = await fetchQuotesForJobs(jobs);
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load estimates.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Estimates</h2>
      <p className="mt-1 text-sm text-slate-400">Quotes across jobs — open a job to edit options.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Quote #</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Job</th>
              </tr>
            </thead>
            <tbody>
              {quotes.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                    No quotes yet.
                  </td>
                </tr>
              ) : (
                quotes.map((row) => (
                  <tr key={row.quoteId} className="border-b border-white/5">
                    <td className="px-4 py-3 text-white">#{row.quoteNumber ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{row.status ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Link href={`/office/jobs/${row.jobId}`} className="text-cyan-200 hover:underline">
                        Job #{row.jobNumber}
                      </Link>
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