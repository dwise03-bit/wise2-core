'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';
import { webBasePath } from '@/lib/hvac-public';
import { formatMoney, orDash, personName } from '@/lib/office-format';
import { nextJobStatuses } from '@/lib/job-transitions';
import { officeInvoiceStatusLabel, officeJobStatusLabel } from '@/lib/office-job-status-labels';
import { afterRepairReadingsNeedOfficeConfirm } from '@/lib/readings-finalize';
import { HvacReadingSetTable } from '@/components/hvac/HvacReadingSetTable';
import { QuoteBuilder } from './QuoteBuilder';
import { PaymentForm } from './PaymentForm';
import { JobEquipmentForm } from './JobEquipmentForm';
import { JobAttachmentsPanel } from './JobAttachmentsPanel';
import { JobTimelinePanel } from './JobTimelinePanel';

type TabId = 'status' | 'readings' | 'quote' | 'invoice' | 'photos' | 'timeline' | 'report';

const TABS: { id: TabId; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'readings', label: 'Readings' },
  { id: 'quote', label: 'Quote' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'photos', label: 'Photos' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'report', label: 'Report' },
];

type QuoteListItem = {
  id: string;
  quoteNumber?: number;
  status?: string;
  options?: unknown[];
};

type Invoice = {
  id: string;
  invoiceNumber?: number;
  status?: string;
  totalCents?: number;
  paidCents?: number;
  quoteId?: string;
};

type Report = {
  status?: string;
  customerSummary?: string | null;
  recommendations?: string | null;
};

type TeamMember = {
  userId: string;
  displayName: string;
};

type Props = {
  jobId: string;
  job: Record<string, unknown>;
  readings: unknown[];
  quotes: unknown[];
  invoice: unknown | null;
  report: unknown | null;
  taxRateBps?: number;
};

const fieldClass =
  'mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white';

function quoteLocked(status: string | undefined): boolean {
  return status === 'APPROVED' || status === 'DECLINED';
}

export function JobDetailTabs({
  jobId,
  job,
  readings,
  quotes,
  invoice,
  report,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('status');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [approvalUrl, setApprovalUrl] = useState<string | null>(null);
  const [reportShareUrl, setReportShareUrl] = useState<string | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [assignedUserId, setAssignedUserId] = useState(
    (job.assignedUserId as string | null | undefined) ?? '',
  );
  const [companyTimeZone, setCompanyTimeZone] = useState('America/New_York');

  const status = String(job.status ?? '');
  const transitions = useMemo(() => nextJobStatuses(status), [status]);
  const customer = job.customer as { firstName?: string; lastName?: string } | undefined;
  const quoteList = quotes as QuoteListItem[];
  const invoiceData = invoice as Invoice | null;
  const reportData = report as Report | null;

  useEffect(() => {
    setAssignedUserId((job.assignedUserId as string | null | undefined) ?? '');
  }, [job.assignedUserId]);

  useEffect(() => {
    suiteJson<TeamMember[]>('team/members')
      .then(setTeam)
      .catch(() => setTeam([]));
    suiteJson<{ companyTimeZone?: string }>('dashboard')
      .then((row) => setCompanyTimeZone(row.companyTimeZone ?? 'America/New_York'))
      .catch(() => setCompanyTimeZone('America/New_York'));
  }, []);

  async function patchJob(body: Record<string, unknown>) {
    setPending(true);
    setError(null);
    try {
      await suiteJson(`jobs/${jobId}`, { method: 'PATCH', body });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setPending(false);
    }
  }

  async function createQuote() {
    setPending(true);
    setError(null);
    try {
      await suiteJson('quotes', { method: 'POST', body: { jobId } });
      router.refresh();
      setTab('quote');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create quote');
    } finally {
      setPending(false);
    }
  }

  async function createApprovalLink(quoteId: string) {
    const expires = new Date();
    expires.setDate(expires.getDate() + 7);
    setPending(true);
    setError(null);
    try {
      const result = await suiteJson<{ token: string }>(`quotes/${quoteId}/approval-links`, {
        method: 'POST',
        body: { expiresAt: expires.toISOString() },
      });
      const path = `${webBasePath()}/approve/${result.token}`;
      const url =
        typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
      setApprovalUrl(url);
      await navigator.clipboard?.writeText(url).catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create link');
    } finally {
      setPending(false);
    }
  }

  async function createInvoice(quoteId: string) {
    setPending(true);
    setError(null);
    try {
      await suiteJson('invoices', {
        method: 'POST',
        body: { jobId, quoteId },
      });
      router.refresh();
      setTab('invoice');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invoice failed — need approved quote with selected option');
    } finally {
      setPending(false);
    }
  }

  async function saveReport(finalize: boolean) {
    if (finalize && afterRepairReadingsNeedOfficeConfirm(readings)) {
      const ok = window.confirm(
        'After-repair readings still show out-of-range checks. Finalize anyway? The customer report will note that readings need rechecking.',
      );
      if (!ok) return;
    }
    const summary =
      (document.getElementById('report-summary') as HTMLTextAreaElement | null)?.value ?? '';
    const recs =
      (document.getElementById('report-recs') as HTMLTextAreaElement | null)?.value ?? '';
    setPending(true);
    setError(null);
    try {
      await suiteJson(`jobs/${jobId}/report`, {
        method: 'PUT',
        body: {
          customerSummary: summary,
          recommendations: recs,
          finalize,
        },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save report');
    } finally {
      setPending(false);
    }
  }

  async function shareReport() {
    const expires = new Date();
    expires.setDate(expires.getDate() + 30);
    setPending(true);
    setError(null);
    try {
      const result = await suiteJson<{ token: string }>(`jobs/${jobId}/report/share-link`, {
        method: 'POST',
        body: { expiresAt: expires.toISOString() },
      });
      const path = `${webBasePath()}/report/${result.token}`;
      const url =
        typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
      setReportShareUrl(url);
      await navigator.clipboard?.writeText(url).catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Share link failed — finalize report first');
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
      <TabBar tab={tab} setTab={setTab} />
      {tab === 'status' ? (
        <div className="wise-panel mt-4 space-y-4 p-6 text-sm text-slate-300">
          <p>
            <span className="text-slate-500">Customer:</span> {personName(customer ?? {})}
          </p>
          <p>
            <span className="text-slate-500">Status:</span>{' '}
            {status ? officeJobStatusLabel(status) : orDash(status)}
          </p>
          <p>
            <span className="text-slate-500">Complaint:</span> {orDash(job.complaint as string)}
          </p>
          <p>
            <span className="text-slate-500">Office notes:</span> {orDash(job.officeNotes as string)}
          </p>
          {!job.equipmentId && job.locationId ? (
            <JobEquipmentForm
              jobId={jobId}
              locationId={String(job.locationId)}
              disabled={pending}
            />
          ) : null}
          <label className="block text-slate-400">
            Assigned technician
            <select
              className={fieldClass}
              value={assignedUserId}
              onChange={(e) => setAssignedUserId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {team.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.displayName}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={pending}
            onClick={() => void patchJob({ assignedUserId: assignedUserId || null })}
            className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-60"
          >
            Save assignment
          </button>
          <div className="flex flex-wrap gap-2">
            {transitions.map((next) => (
              <button
                key={next}
                type="button"
                disabled={pending}
                onClick={() => void patchJob({ status: next })}
                className="rounded-full bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-400/30 disabled:opacity-60"
              >
                → {officeJobStatusLabel(next)}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'readings' ? (
        <div className="wise-panel mt-4 space-y-4 overflow-x-auto p-4">
          <ReadingComparisonBlock comparison={job.readingComparisonJson} />
          <HvacReadingSetTable sets={readings} companyTimeZone={companyTimeZone} />
        </div>
      ) : null}

      {tab === 'quote' ? (
        <div className="mt-4 space-y-4">
          <button
            type="button"
            disabled={pending}
            onClick={() => void createQuote()}
            className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            New quote
          </button>
          {quoteList.length === 0 ? (
            <p className="wise-panel p-6 text-sm text-slate-400">No quotes for this job.</p>
          ) : (
            quoteList.map((quote) => (
              <QuoteBuilder
                key={quote.id}
                jobId={jobId}
                quote={quote as Parameters<typeof QuoteBuilder>[0]['quote']}
                disabled={pending}
                onApprovalLink={() => void createApprovalLink(quote.id)}
                onCreateInvoice={() => void createInvoice(quote.id)}
                showCreateInvoice={!invoiceData}
              />
            ))
          )}
          {approvalUrl ? (
            <p className="break-all text-xs text-cyan-200">Copied approval URL: {approvalUrl}</p>
          ) : null}
        </div>
      ) : null}

      {tab === 'invoice' ? (
        <div className="wise-panel mt-4 space-y-3 p-6 text-sm text-slate-300">
          {!invoiceData ? (
            <p className="text-slate-400">Invoice not created yet — approve a quote first.</p>
          ) : (
            <>
              <p>
                <span className="text-slate-500">Number:</span> {invoiceData.invoiceNumber ?? '—'}
              </p>
              <p>
                <span className="text-slate-500">Status:</span>{' '}
                {invoiceData.status ? officeInvoiceStatusLabel(invoiceData.status) : '—'}
              </p>
              {invoiceData.status === 'DRAFT' ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    setPending(true);
                    setError(null);
                    try {
                      await suiteJson(`invoices/${invoiceData.id}/send`, { method: 'POST', body: {} });
                      router.refresh();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Could not mark invoice sent');
                    } finally {
                      setPending(false);
                    }
                  }}
                  className="rounded-full bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-100 ring-1 ring-cyan-400/40 disabled:opacity-60"
                >
                  Mark as sent
                </button>
              ) : null}
              <p>
                <span className="text-slate-500">Total:</span> {formatMoney(invoiceData.totalCents)}
              </p>
              <p>
                <span className="text-slate-500">Paid:</span> {formatMoney(invoiceData.paidCents)}
              </p>
              {invoiceData.status === 'DRAFT' ? (
                <p className="text-xs text-amber-200/90">
                  Mark the invoice as sent before recording payment.
                </p>
              ) : null}
              <PaymentForm
                invoiceId={invoiceData.id}
                invoiceNumber={invoiceData.invoiceNumber}
                companyTimeZone={companyTimeZone}
                totalCents={invoiceData.totalCents}
                paidCents={invoiceData.paidCents}
                disabled={pending || invoiceData.status === 'DRAFT'}
                onSubmit={async (body) => {
                  setPending(true);
                  setError(null);
                  try {
                    await suiteJson(`invoices/${invoiceData.id}/payments`, {
                      method: 'POST',
                      body,
                    });
                    router.refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Payment failed');
                  } finally {
                    setPending(false);
                  }
                }}
              />
            </>
          )}
        </div>
      ) : null}

      {tab === 'photos' ? (
        <div className="wise-panel mt-4 p-4">
          <JobAttachmentsPanel jobId={jobId} />
        </div>
      ) : null}

      {tab === 'timeline' ? (
        <div className="wise-panel mt-4 p-4">
          <JobTimelinePanel jobId={jobId} />
        </div>
      ) : null}

      {tab === 'report' ? (
        <div className="wise-panel mt-4 space-y-3 p-6 text-sm text-slate-300">
          <p>
            <span className="text-slate-500">Status:</span> {reportData?.status ?? '—'}
          </p>
          <label className="block text-slate-400">
            Customer summary
            <textarea
              id="report-summary"
              className={`${fieldClass} min-h-[100px]`}
              defaultValue={reportData?.customerSummary ?? ''}
            />
          </label>
          <label className="block text-slate-400">
            Recommendations
            <textarea
              id="report-recs"
              className={`${fieldClass} min-h-[80px]`}
              defaultValue={reportData?.recommendations ?? ''}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => void saveReport(false)}
              className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium disabled:opacity-60"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void saveReport(true)}
              className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
            >
              Finalize
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void shareReport()}
              className="rounded-full bg-emerald-500/20 px-4 py-2 text-xs text-emerald-100 disabled:opacity-60"
            >
              Share link
            </button>
          </div>
          {reportShareUrl ? (
            <p className="break-all text-xs text-cyan-200">Copied: {reportShareUrl}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ReadingComparisonBlock({ comparison }: { comparison: unknown }) {
  if (!comparison || typeof comparison !== 'object') {
    return <p className="text-sm text-slate-500">Test-in vs test-out comparison appears after both readings are saved.</p>;
  }
  const metrics = (comparison as { metrics?: { label: string; before?: number | null; after?: number | null; delta?: number | null }[] }).metrics;
  if (!metrics?.length) {
    return <p className="text-sm text-slate-500">No comparison metrics yet.</p>;
  }
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-white">Test-in / test-out</h4>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[360px] text-left text-xs text-slate-300">
          <thead>
            <tr className="text-slate-500">
              <th className="py-1 pr-3">Metric</th>
              <th className="py-1 pr-3">Before</th>
              <th className="py-1 pr-3">After</th>
              <th className="py-1">Δ</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.label}>
                <td className="py-1 pr-3">{m.label}</td>
                <td className="py-1 pr-3">{m.before ?? '—'}</td>
                <td className="py-1 pr-3">{m.after ?? '—'}</td>
                <td className="py-1">{m.delta ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TabBar({ tab, setTab }: { tab: TabId; setTab: (id: TabId) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setTab(item.id)}
          className={`rounded-full px-4 py-2 text-sm font-medium ${
            tab === item.id
              ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/40'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}