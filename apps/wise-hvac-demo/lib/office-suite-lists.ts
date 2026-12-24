import 'server-only';

import { suiteFetchServer } from './suite-api-server';

export type JobStub = { id: string; jobNumber: number };

export async function fetchJobsStub(): Promise<JobStub[]> {
  const res = await suiteFetchServer('jobs');
  if (!res.ok) return [];
  return (await res.json()) as JobStub[];
}

export async function fetchQuotesForJobs(jobs: JobStub[]) {
  const rows: {
    quoteId: string;
    quoteNumber?: number;
    status?: string;
    jobId: string;
    jobNumber: number;
  }[] = [];

  await Promise.all(
    jobs.slice(0, 80).map(async (job) => {
      const res = await suiteFetchServer(`jobs/${job.id}/quotes`);
      if (!res.ok) return;
      const quotes = (await res.json()) as { id: string; quoteNumber?: number; status?: string }[];
      for (const q of quotes) {
        rows.push({
          quoteId: q.id,
          quoteNumber: q.quoteNumber,
          status: q.status,
          jobId: job.id,
          jobNumber: job.jobNumber,
        });
      }
    }),
  );

  return rows.sort((a, b) => (b.quoteNumber ?? 0) - (a.quoteNumber ?? 0));
}

export type InvoiceRow = {
  id: string;
  invoiceNumber?: number;
  status?: string;
  totalCents?: number;
  paidCents?: number;
  jobId: string;
  jobNumber: number;
};

export async function fetchInvoicesForJobs(jobs: JobStub[]): Promise<InvoiceRow[]> {
  const rows: InvoiceRow[] = [];
  await Promise.all(
    jobs.slice(0, 80).map(async (job) => {
      const res = await suiteFetchServer(`jobs/${job.id}/invoice`);
      if (!res.ok) return;
      const inv = (await res.json()) as InvoiceRow | null;
      if (inv && typeof inv === 'object' && 'id' in inv && inv.id) {
        rows.push({ ...inv, jobId: job.id, jobNumber: job.jobNumber });
      }
    }),
  );
  return rows.sort((a, b) => (b.invoiceNumber ?? 0) - (a.invoiceNumber ?? 0));
}

export type PaymentRow = {
  id: string;
  amountCents: number;
  method?: string;
  receivedAt?: string;
  invoiceId: string;
  invoiceNumber?: number;
  jobId: string;
  jobNumber: number;
};

export async function fetchPaymentsForJobs(jobs: JobStub[]): Promise<PaymentRow[]> {
  const invoices = await fetchInvoicesForJobs(jobs);
  const payments: PaymentRow[] = [];

  await Promise.all(
    invoices.map(async (inv) => {
      const res = await suiteFetchServer(`jobs/${inv.jobId}/invoice`);
      if (!res.ok) return;
      const full = (await res.json()) as {
        id: string;
        invoiceNumber?: number;
        payments?: { id: string; amountCents: number; method?: string; receivedAt?: string }[];
      };
      for (const p of full.payments ?? []) {
        payments.push({
          id: p.id,
          amountCents: p.amountCents,
          method: p.method,
          receivedAt: p.receivedAt,
          invoiceId: full.id,
          invoiceNumber: full.invoiceNumber,
          jobId: inv.jobId,
          jobNumber: inv.jobNumber,
        });
      }
    }),
  );

  return payments.sort(
    (a, b) => new Date(b.receivedAt ?? 0).getTime() - new Date(a.receivedAt ?? 0).getTime(),
  );
}

export type ReportRow = {
  jobId: string;
  jobNumber: number;
  status?: string;
  finalizedAt?: string | null;
};

export async function fetchReportsForJobs(jobs: JobStub[]): Promise<ReportRow[]> {
  const rows: ReportRow[] = [];
  await Promise.all(
    jobs.slice(0, 80).map(async (job) => {
      const res = await suiteFetchServer(`jobs/${job.id}/report`);
      if (!res.ok) return;
      const report = (await res.json()) as { status?: string; finalizedAt?: string | null } | null;
      if (report) {
        rows.push({
          jobId: job.id,
          jobNumber: job.jobNumber,
          status: report.status,
          finalizedAt: report.finalizedAt,
        });
      }
    }),
  );
  return rows.sort((a, b) => (b.jobNumber ?? 0) - (a.jobNumber ?? 0));
}