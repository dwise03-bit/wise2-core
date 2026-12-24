import Link from 'next/link';
import { SuiteApiError } from '@/lib/suite-api-server';
import { fetchJobsStub, fetchPaymentsForJobs } from '@/lib/office-suite-lists';
import { formatMoney, formatWhen } from '@/lib/office-format';

export const dynamic = 'force-dynamic';

export default async function OfficePaymentsPage() {
  let loadError: string | null = null;
  let payments: Awaited<ReturnType<typeof fetchPaymentsForJobs>> = [];

  try {
    const jobs = await fetchJobsStub();
    payments = await fetchPaymentsForJobs(jobs);
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load payments.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Payments</h2>
      <p className="mt-1 text-sm text-slate-400">Recorded payments from job invoices.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Job</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="border-b border-white/5">
                    <td className="px-4 py-3 text-slate-300">{formatWhen(p.receivedAt)}</td>
                    <td className="px-4 py-3 text-white">{formatMoney(p.amountCents)}</td>
                    <td className="px-4 py-3 text-slate-400">{p.method ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{p.invoiceNumber ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Link href={`/office/jobs/${p.jobId}`} className="text-cyan-200 hover:underline">
                        #{p.jobNumber}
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