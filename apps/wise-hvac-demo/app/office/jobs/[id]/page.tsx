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
    if (job.readingSets) readings = job.readingSets as unknown[];
    if (job.quotes) quotes = job.quotes as unknown[];
    if (job.invoice) invoice = job.invoice;
    if (job.report) report = job.report;
  } catch (error) {
    if (error instanceof SuiteApiError && error.status === 404) notFound();
    throw error;
  }

  const jobNumber = job.jobNumber as number | undefined;

  return (
    <div>
      <Link href="/office" className="text-sm text-cyan-200/80 hover:text-cyan-100">
        ← Schedule
      </Link>
      <h2 className="mt-4 text-2xl font-semibold text-white">Job #{jobNumber ?? 'DEMO'}</h2>
      <p className="text-sm text-slate-400">Suite work order — simulated service data.</p>
      <JobDetailTabs job={job} readings={readings} quotes={quotes} invoice={invoice} report={report} />
    </div>
  );
}