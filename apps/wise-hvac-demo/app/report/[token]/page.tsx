'use client';

import { useEffect, useState } from 'react';
import { suiteFetch } from '@/lib/suite-api';
import { formatMoney } from '@/lib/office-format';
import { scrubCustomerFacingDiagnosticText } from '@/lib/customer-facing-copy';
import { checkResultPlain } from '@/lib/reading-labels';
import { officeInvoiceStatusLabel } from '@/lib/office-job-status-labels';

type ReadingSection = {
  sectionTitle: string;
  capturedAtLabel?: string | null;
  source?: string;
  measurements: { label: string; value: string }[];
  checks: { label: string; result: string; explanation?: string }[];
};

type PublicReport = {
  jobNumber?: number;
  customerName?: string | null;
  serviceDate?: string | null;
  customerSummary?: string;
  recommendations?: string;
  company?: { displayName?: string; phone?: string; address?: string } | null;
  readings?: ReadingSection[];
  approvedWork?: { optionName?: string; totalCents?: number } | null;
  invoice?: {
    invoiceNumber?: number;
    totalCents?: number;
    paidCents?: number;
    status?: string;
    balanceDueCents?: number | null;
  } | null;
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

  const companyName = report.company?.displayName?.trim();

  return (
    <main className="mx-auto max-w-3xl bg-white p-6 text-slate-900 print:p-8">
      <header className="border-b-2 border-slate-800 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-700">WISE²</p>
        <h1 className="text-2xl font-bold">
          {companyName ? `${companyName} — Service report` : 'Service report'}
        </h1>
        {report.jobNumber != null ? (
          <p className="text-sm text-slate-600">Job #{report.jobNumber}</p>
        ) : null}
        {report.customerName ? (
          <p className="text-sm text-slate-600">{report.customerName}</p>
        ) : null}
        {report.serviceDate ? <p className="text-sm text-slate-500">{report.serviceDate}</p> : null}
        {report.company?.phone || report.company?.address ? (
          <p className="mt-2 text-xs text-slate-500">
            {[report.company.phone, report.company.address].filter(Boolean).join(' · ')}
          </p>
        ) : null}
      </header>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Summary</h2>
        {report.customerSummary?.trim() ? (
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{report.customerSummary}</p>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No summary provided.</p>
        )}
      </section>

      {report.readings && report.readings.length > 0 ? (
        <section className="mt-6 space-y-6">
          <h2 className="text-lg font-semibold">Readings</h2>
          {report.readings.map((section, index) => (
            <article key={index} className="rounded border border-slate-200 p-4">
              <h3 className="font-medium text-slate-900">{section.sectionTitle}</h3>
              <p className="text-xs text-slate-500">
                {[section.capturedAtLabel, section.source].filter(Boolean).join(' · ')}
              </p>
              {section.measurements.length > 0 ? (
                <ul className="mt-3 divide-y border text-sm">
                  {section.measurements.map((row, i) => (
                    <li key={i} className="flex justify-between gap-4 px-3 py-2">
                      <span>{row.label}</span>
                      <span className="font-mono">{row.value}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">No measurements recorded for this section.</p>
              )}
              {section.checks.length > 0 ? (
                <ul className="mt-3 space-y-2 text-sm">
                  {section.checks.map((c, i) => (
                    <li key={i} className="rounded border border-slate-100 p-2">
                      <div className="flex justify-between font-medium">
                        <span>{c.label}</span>
                        <span>{checkResultPlain(c.result)}</span>
                      </div>
                      {c.explanation ? (
                        <p className="mt-1 text-slate-600">
                          {scrubCustomerFacingDiagnosticText(c.explanation)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </section>
      ) : (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Readings</h2>
          <p className="mt-2 text-sm text-slate-500">No reading sections on this report.</p>
        </section>
      )}

      {report.approvedWork?.optionName ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Approved work</h2>
          <p className="text-sm">
            {report.approvedWork.optionName}
            {report.approvedWork.totalCents != null
              ? ` — ${formatMoney(report.approvedWork.totalCents)}`
              : ''}
          </p>
        </section>
      ) : null}

      {report.recommendations?.trim() ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Recommendations</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{report.recommendations}</p>
        </section>
      ) : null}

      {report.invoice ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Invoice</h2>
          <p className="text-sm">
            Invoice #{report.invoice.invoiceNumber} —{' '}
            {officeInvoiceStatusLabel(String(report.invoice.status ?? ''))}
          </p>
          {report.invoice.balanceDueCents != null ? (
            <p className="text-sm font-semibold">
              Balance due: {formatMoney(report.invoice.balanceDueCents)}
            </p>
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