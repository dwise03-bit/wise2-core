import Link from 'next/link';
import { SuiteApiError } from '@/lib/suite-api-server';
import { fetchInvoicesForJobs, fetchJobsStub } from '@/lib/office-suite-lists';
import { formatMoney } from '@/lib/office-format';

export const dynamic = 'force-dynamic';

export default async function OfficeInvoicesPage() {
  let loadError: string | null = null;
  let invoices: Awaited<ReturnType<typeof fetchInvoicesForJobs>> = [];

  try {
    const jobs = await fetchJobsStub();
    invoices = await fetchInvoicesForJobs(jobs);
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load invoices.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Invoices</h2>
      <p className="mt-1 text-sm text-slate-400">Invoices tied to jobs in the suite.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice #</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Paid</th>
                <th className="px-4 py-3 font-medium">Job</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No invoices yet.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-white/5">
                    <td className="px-4 py-3 text-white">{inv.invoiceNumber ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{inv.status ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-200">{formatMoney(inv.totalCents)}</td>
                    <td className="px-4 py-3 text-slate-200">{formatMoney(inv.paidCents)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/office/jobs/${inv.jobId}`} className="text-cyan-200 hover:underline">
                        #{inv.jobNumber}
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