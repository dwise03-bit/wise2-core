import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { JobDetailTabs } from '../../components/JobDetailTabs';

export const dynamic = 'force-dynamic';

export default async function OfficeJobDetailPage({ params }: { params: { id: string } }) {
  let job: Record<string, unknown>;
  let readings: unknown[] = [];
  let quotes: unknown[] = [];
  let invoice: unknown | null = null;
  let report: unknown | null = null;

  try {
    job = await suiteJsonServer<Record<string, unknown>>(`jobs/${params.id}`);
    try {
      readings = await suiteJsonServer<unknown[]>(`jobs/${params.id}/readings`);
    } catch {
      readings = (job.readingSets as unknown[]) ?? [];
    }
    try {
      quotes = await suiteJsonServer<unknown[]>(`jobs/${params.id}/quotes`);
    } catch {
      quotes = (job.quotes as unknown[]) ?? [];
    }
    try {
      invoice = await suiteJsonServer<unknown>(`jobs/${params.id}/invoice`);
    } catch {
      invoice = job.invoice ?? null;
    }
    try {
      report = await suiteJsonServer<unknown>(`jobs/${params.id}/report`);
    } catch {
      report = job.report ?? null;
    }
  } catch (error) {
    if (error instanceof SuiteApiError && error.status === 404) notFound();
    throw error;
  }

  const jobNumber = job.jobNumber as number | undefined;
  let taxRateBps = 0;
  try {
    const settings = await suiteJsonServer<{ taxRateBps?: number }>('settings');
    taxRateBps = settings.taxRateBps ?? 0;
  } catch {
    taxRateBps = 0;
  }

  return (
    <div>
      <Link href="/office/jobs" className="text-sm text-cyan-200/80 hover:text-cyan-100">
        ← Jobs
      </Link>
      <h2 className="mt-4 text-2xl font-semibold text-white">
        Job #{jobNumber != null ? jobNumber : '—'}
      </h2>
      <p className="mb-6 text-sm text-slate-400">Work order detail — status, quotes, billing, and report.</p>
      <JobDetailTabs
        jobId={params.id}
        job={job}
        readings={readings}
        quotes={quotes}
        invoice={invoice}
        report={report}
        taxRateBps={taxRateBps}
      />
    </div>
  );
}