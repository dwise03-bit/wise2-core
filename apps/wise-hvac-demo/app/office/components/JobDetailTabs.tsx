'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';
import { webBasePath } from '@/lib/hvac-public';
import { formatMoney, orDash, personName } from '@/lib/office-format';
import { nextJobStatuses } from '@/lib/job-transitions';
import { HvacReadingSetTable } from '@/components/hvac/HvacReadingSetTable';

type TabId = 'status' | 'readings' | 'quote' | 'invoice' | 'report';

const TABS: { id: TabId; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'readings', label: 'Readings' },
  { id: 'quote', label: 'Quote' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'report', label: 'Report' },
];

type QuoteOption = {
  id?: string;
  position?: number;
  name?: string;
  totalCents?: number;
  lines?: { description?: string; quantity?: number; unitPriceCents?: number }[];
};

type Quote = {
  id: string;
  quoteNumber?: number;
  status?: string;
  options?: QuoteOption[];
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

type Props = {
  jobId: string;
  job: Record<string, unknown>;
  readings: unknown[];
  quotes: unknown[];
  invoice: unknown | null;
  report: unknown | null;
};

const fieldClass =
  'mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white';

export function JobDetailTabs({ jobId, job, readings, quotes, invoice, report }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('status');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [approvalUrl, setApprovalUrl] = useState<string | null>(null);
  const [reportShareUrl, setReportShareUrl] = useState<string | null>(null);

  const status = String(job.status ?? '');
  const transitions = useMemo(() => nextJobStatuses(status), [status]);
  const customer = job.customer as { firstName?: string; lastName?: string } | undefined;
  const quoteList = quotes as Quote[];
  const invoiceData = invoice as Invoice | null;
  const reportData = report as Report | null;
  const assignedUserId = (job.assignedUserId as string | null | undefined) ?? '';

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

  async function addQuoteOption(quoteId: string, position: number) {
    const name = window.prompt(`Option ${position} name`, `Option ${position}`);
    if (!name) return;
    const desc = window.prompt('Line item description', 'Service repair') ?? 'Service repair';
    const unit = Number(window.prompt('Unit price (USD)', '250') ?? '250');
    setPending(true);
    setError(null);
    try {
      await suiteJson(`quotes/${quoteId}/options`, {
        method: 'POST',
        body: {
          position,
          name,
          lines: [{ description: desc, quantity: 1, unitPriceCents: Math.round(unit * 100) }],
        },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save option');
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

  async function recordPayment(invoiceId: string, amountCents: number) {
    setPending(true);
    setError(null);
    try {
      await suiteJson(`invoices/${invoiceId}/payments`, {
        method: 'POST',
        body: {
          amountCents,
          method: 'CARD',
          receivedAt: new Date().toISOString(),
        },
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setPending(false);
    }
  }

  async function saveReport(finalize: boolean) {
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
            <span className="text-slate-500">Status:</span> {orDash(status)}
          </p>
          <p>
            <span className="text-slate-500">Complaint:</span> {orDash(job.complaint as string)}
          </p>
          <p>
            <span className="text-slate-500">Office notes:</span> {orDash(job.officeNotes as string)}
          </p>
          <label className="block text-slate-400">
            Assigned user ID
            <input
              className={fieldClass}
              defaultValue={assignedUserId}
              id="assign-user-id"
              placeholder="Wise² user UUID"
            />
          </label>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const el = document.getElementById('assign-user-id') as HTMLInputElement;
              void patchJob({ assignedUserId: el.value || null });
            }}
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
                → {next}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'readings' ? (
        <div className="wise-panel mt-4 overflow-x-auto p-4">
          <HvacReadingSetTable sets={readings} />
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
              <div key={quote.id} className="wise-panel space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-white">Quote #{quote.quoteNumber ?? '—'}</p>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{quote.status}</span>
                </div>
                <ul className="space-y-1 text-sm text-slate-300">
                  {(quote.options ?? []).map((opt) => (
                    <li key={opt.id ?? opt.position}>
                      {opt.name ?? `Option ${opt.position}`} — {formatMoney(opt.totalCents)}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3].map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      disabled={pending}
                      onClick={() => void addQuoteOption(quote.id, pos)}
                      className="rounded-full bg-white/10 px-3 py-1 text-xs text-white disabled:opacity-60"
                    >
                      Add option {pos}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void createApprovalLink(quote.id)}
                    className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs text-emerald-100 disabled:opacity-60"
                  >
                    Approval link
                  </button>
                  {!invoiceData ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => void createInvoice(quote.id)}
                      className="rounded-full bg-white/10 px-3 py-1 text-xs text-white disabled:opacity-60"
                    >
                      Create invoice
                    </button>
                  ) : null}
                </div>
                {approvalUrl ? (
                  <p className="break-all text-xs text-cyan-200">Copied: {approvalUrl}</p>
                ) : null}
              </div>
            ))
          )}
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
                <span className="text-slate-500">Status:</span> {invoiceData.status ?? '—'}
              </p>
              <p>
                <span className="text-slate-500">Total:</span> {formatMoney(invoiceData.totalCents)}
              </p>
              <p>
                <span className="text-slate-500">Paid:</span> {formatMoney(invoiceData.paidCents)}
              </p>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  const raw = window.prompt('Payment amount USD', '100');
                  if (!raw) return;
                  const cents = Math.round(Number(raw) * 100);
                  if (!Number.isFinite(cents) || cents < 1) return;
                  void recordPayment(invoiceData.id, cents);
                }}
                className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
              >
                Record payment
              </button>
            </>
          )}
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