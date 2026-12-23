'use client';

import { useEffect, useState } from 'react';
import { suiteFetch } from '@/lib/suite-api';

type PublicReport = {
  jobNumber?: number;
  customerSummary?: string;
  recommendations?: string;
  company?: { displayName?: string };
  readings?: {
    label: string;
    value: string;
    source?: string;
  }[];
  checks?: { label: string; result: string; explanation?: string }[];
  invoice?: { invoiceNumber?: number; totalCents?: number; paidCents?: number; status?: string };
  guidanceNote?: string;
};

export default function CustomerReportPage({ params }: { params: { token: string } }) {
  const { token } = params;
  const [report, setReport] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    suiteFetch(`public/report/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('This report link is invalid or expired.');
        return res.json() as Promise<PublicReport>;
      })
      .then(setReport)
      .catch((e: Error) => setError(e.message));
  }, [token]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-6 text-slate-900 print:text-black">
        <h1 className="text-xl font-semibold">WISE² service report</h1>
        <p className="mt-4 text-rose-700">{error}</p>
      </main>
    );
  }

  if (!report) {
    return <main className="p-6 text-slate-500">Loading report…</main>;
  }

  const balance =
    report.invoice && report.invoice.totalCents != null && report.invoice.paidCents != null
      ? report.invoice.totalCents - report.invoice.paidCents
      : null;

  return (
    <main className="mx-auto max-w-3xl bg-white p-6 text-slate-900 print:p-8">
      <header className="border-b-2 border-slate-800 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-700">WISE²</p>
        <h1 className="text-2xl font-bold">
          {report.company?.displayName ?? 'DEMO HVAC Company'} — Service report
        </h1>
        {report.jobNumber != null ? (
          <p className="text-sm text-slate-600">Job #{report.jobNumber}</p>
        ) : null}
      </header>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Summary</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
          {report.customerSummary ?? 'DEMO — summary pending finalization.'}
        </p>
      </section>

      {report.readings && report.readings.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Key readings</h2>
          <ul className="mt-2 divide-y border text-sm">
            {report.readings.map((row, i) => (
              <li key={i} className="flex justify-between gap-4 px-3 py-2">
                <span>
                  {row.label}
                  {row.source ? (
                    <span className="ml-2 text-xs uppercase text-slate-500">{row.source}</span>
                  ) : null}
                </span>
                <span className="font-mono">{row.value}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {report.checks && report.checks.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Diagnostic checks</h2>
          <ul className="mt-2 space-y-3 text-sm">
            {report.checks.map((c, i) => (
              <li key={i} className="rounded border border-slate-200 p-3">
                <div className="flex justify-between font-medium">
                  <span>{c.label}</span>
                  <span>{c.result}</span>
                </div>
                {c.explanation ? <p className="mt-1 text-slate-600">{c.explanation}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {report.recommendations ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Recommendations</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{report.recommendations}</p>
        </section>
      ) : null}

      {report.invoice ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Invoice</h2>
          <p className="text-sm">
            Invoice #{report.invoice.invoiceNumber} — {report.invoice.status}
          </p>
          {balance != null ? (
            <p className="text-sm font-semibold">Balance due: ${(balance / 100).toFixed(2)}</p>
          ) : null}
        </section>
      ) : null}

      <footer className="mt-10 border-t pt-4 text-xs text-slate-600">
        {report.guidanceNote ??
          'Guidance only. Follow the equipment data plate and manufacturer instructions. The technician makes the final call.'}
      </footer>

      <button
        type="button"
        className="mt-6 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white print:hidden"
        onClick={() => window.print()}
      >
        Save as PDF (print)
      </button>
    </main>
  );
}