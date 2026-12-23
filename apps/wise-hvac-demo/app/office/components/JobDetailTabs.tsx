'use client';

import { useState } from 'react';

type TabId = 'status' | 'readings' | 'quote' | 'invoice' | 'report';

const TABS: { id: TabId; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'readings', label: 'Readings' },
  { id: 'quote', label: 'Quote' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'report', label: 'Report' },
];

type Props = {
  job: Record<string, unknown>;
  readings: unknown[];
  quotes: unknown[];
  invoice: unknown | null;
  report: unknown | null;
};

function formatMoney(cents: number | undefined) {
  if (typeof cents !== 'number') return 'DEMO';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function JobDetailTabs({ job, readings, quotes, invoice, report }: Props) {
  const [tab, setTab] = useState<TabId>('status');

  const customer = job.customer as { firstName?: string; lastName?: string } | undefined;
  const customerName = customer
    ? `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim()
    : 'DEMO customer';

  return (
    <div>
      <TabBar tab={tab} setTab={setTab} />
      {tab === 'status' ? (
        <div className="wise-panel mt-4 space-y-3 p-6 text-sm text-slate-300">
          <p>
            <span className="text-slate-500">Customer:</span> {customerName}
          </p>
          <p>
            <span className="text-slate-500">Status:</span> {String(job.status ?? 'DEMO')}
          </p>
          <p>
            <span className="text-slate-500">Complaint:</span> {String(job.complaint ?? '')}
          </p>
          <p>
            <span className="text-slate-500">Office notes:</span>{' '}
            {String(job.officeNotes ?? 'DEMO — none')}
          </p>
          <p>
            <span className="text-slate-500">Tech notes:</span> {String(job.techNotes ?? 'DEMO — none')}
          </p>
        </div>
      ) : null}

      {tab === 'readings' ? (
        <div className="wise-panel mt-4 overflow-x-auto p-4">
          {readings.length === 0 ? (
            <p className="text-sm text-slate-400">DEMO — No reading sets captured yet.</p>
          ) : (
            <pre className="text-xs text-slate-300">{JSON.stringify(readings, null, 2)}</pre>
          )}
        </div>
      ) : null}

      {tab === 'quote' ? (
        <div className="mt-4 space-y-4">
          {quotes.length === 0 ? (
            <p className="wise-panel p-6 text-sm text-slate-400">DEMO — No quotes for this job.</p>
          ) : (
            quotes.map((raw, index) => {
              const quote = raw as {
                id?: string;
                quoteNumber?: number;
                status?: string;
                options?: { name?: string; totalCents?: number }[];
              };
              return (
                <QuoteCard
                  key={quote.id ?? index}
                  title={`Quote #${quote.quoteNumber ?? '—'}`}
                  status={quote.status ?? 'DEMO'}
                  options={quote.options ?? []}
                />
              );
            })
          )}
        </div>
      ) : null}

      {tab === 'invoice' ? (
        <div className="wise-panel mt-4 space-y-2 p-6 text-sm text-slate-300">
          {!invoice ? (
            <p className="text-slate-400">DEMO — Invoice not created yet.</p>
          ) : (
            <>
              <p>
                <span className="text-slate-500">Number:</span>{' '}
                {String((invoice as { invoiceNumber?: number }).invoiceNumber ?? '—')}
              </p>
              <p>
                <span className="text-slate-500">Status:</span>{' '}
                {String((invoice as { status?: string }).status ?? 'DEMO')}
              </p>
              <p>
                <span className="text-slate-500">Total:</span>{' '}
                {formatMoney((invoice as { totalCents?: number }).totalCents)}
              </p>
            </>
          )}
        </div>
      ) : null}

      {tab === 'report' ? (
        <div className="wise-panel mt-4 space-y-3 p-6 text-sm text-slate-300">
          {!report ? (
            <p className="text-slate-400">DEMO — Report draft not saved yet.</p>
          ) : (
            <>
              <p>
                <span className="text-slate-500">Status:</span>{' '}
                {String((report as { status?: string }).status ?? 'DEMO')}
              </p>
              <p className="whitespace-pre-wrap">
                {(report as { customerSummary?: string }).customerSummary ?? 'DEMO summary'}
              </p>
              <p className="whitespace-pre-wrap text-slate-400">
                {(report as { recommendations?: string }).recommendations ?? ''}
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function TabBar({
  tab,
  setTab,
}: {
  tab: TabId;
  setTab: (id: TabId) => void;
}) {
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

function QuoteCard({
  title,
  status,
  options,
}: {
  title: string;
  status: string;
  options: { name?: string; totalCents?: number }[];
}) {
  return (
    <div className="wise-panel p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-white">{title}</p>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{status}</span>
      </div>
      <ul className="mt-3 space-y-1 text-sm text-slate-300">
        {options.map((opt, i) => (
          <li key={i}>
            {opt.name ?? 'DEMO option'} — {formatMoney(opt.totalCents)}
          </li>
        ))}
      </ul>
    </div>
  );
}