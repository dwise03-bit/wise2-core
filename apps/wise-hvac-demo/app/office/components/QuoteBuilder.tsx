'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';
import { formatMoney } from '@/lib/office-format';
import { officeQuoteStatusLabel } from '@/lib/office-job-status-labels';

type PriceItem = {
  id: string;
  name: string;
  unitPriceCents: number;
  taxable: boolean;
};

type QuoteLine = {
  id?: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  taxable: boolean;
  priceItemId?: string;
  lineTotalCents?: number;
};

type QuoteOption = {
  id?: string;
  position?: number;
  name?: string;
  summary?: string;
  totalCents?: number;
  subtotalCents?: number;
  taxCents?: number;
  lines?: QuoteLine[];
};

type Quote = {
  id: string;
  quoteNumber?: number;
  status?: string;
  lockedAt?: string | null;
  options?: QuoteOption[];
};

function isQuoteLocked(quote: Quote): boolean {
  const status = quote.status ?? '';
  return Boolean(quote.lockedAt) || status === 'APPROVED' || status === 'DECLINED';
}

function emptyLine(): QuoteLine {
  return { description: '', quantity: 1, unitPriceCents: 0, taxable: true };
}

function estimateLineTotal(line: QuoteLine): number {
  return Math.round(line.quantity * line.unitPriceCents);
}

function estimateOptionSubtotal(lines: QuoteLine[]): number {
  return lines.reduce((sum, line) => sum + estimateLineTotal(line), 0);
}

type TemplateRow = { id: string; name: string };

type Props = {
  jobId?: string;
  quote: Quote;
  disabled?: boolean;
  onApprovalLink?: () => void;
  onCreateInvoice?: () => void;
  showCreateInvoice?: boolean;
};

export function QuoteBuilder({
  jobId,
  quote,
  disabled,
  onApprovalLink,
  onCreateInvoice,
  showCreateInvoice,
}: Props) {
  const router = useRouter();
  const locked = isQuoteLocked(quote);
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [drafts, setDrafts] = useState<Record<number, QuoteOption>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void suiteJson<PriceItem[]>('price-items')
      .then(setPriceItems)
      .catch(() => setPriceItems([]));
    void suiteJson<TemplateRow[]>('quote-templates')
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, []);

  useEffect(() => {
    const next: Record<number, QuoteOption> = {};
    for (let pos = 1; pos <= 3; pos += 1) {
      const existing = quote.options?.find((o) => o.position === pos);
      next[pos] = existing
        ? {
            ...existing,
            lines: existing.lines?.length ? [...existing.lines] : [emptyLine()],
          }
        : { position: pos, name: `Option ${pos}`, lines: [emptyLine()] };
    }
    setDrafts(next);
  }, [quote]);

  const persistOption = useCallback(
    async (position: number) => {
      const draft = drafts[position];
      if (!draft?.name?.trim()) {
        setError('Each option needs a name.');
        return;
      }
      const lines = (draft.lines ?? []).filter((l) => l.description.trim());
      if (lines.length === 0) {
        setError('Add at least one line item.');
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await suiteJson(`quotes/${quote.id}/options`, {
          method: 'POST',
          body: {
            id: draft.id,
            position,
            name: draft.name.trim(),
            summary: draft.summary?.trim() || undefined,
            lines: lines.map((line) => ({
              id: line.id,
              description: line.description.trim(),
              quantity: line.quantity,
              unitPriceCents: line.unitPriceCents,
              taxable: line.taxable,
              priceItemId: line.priceItemId,
            })),
          },
        });
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save option');
      } finally {
        setBusy(false);
      }
    },
    [drafts, quote.id, router],
  );

  const applyTemplate = async () => {
    if (!jobId || !templateId || locked) return;
    setBusy(true);
    setError(null);
    try {
      await suiteJson(`jobs/${jobId}/quotes/from-template`, {
        method: 'POST',
        body: { templateId },
      });
      setTemplateId('');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Template apply failed');
    } finally {
      setBusy(false);
    }
  };

  const presentQuote = async () => {
    setBusy(true);
    setError(null);
    try {
      await suiteJson(`quotes/${quote.id}/present`, { method: 'POST', body: {} });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Present failed');
    } finally {
      setBusy(false);
    }
  };

  const optionBlocks = useMemo(() => [1, 2, 3] as const, []);

  return (
    <div className="wise-panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-white">Quote #{quote.quoteNumber ?? '—'}</p>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">
          {officeQuoteStatusLabel(String(quote.status ?? ''))}
        </span>
      </div>
      {locked ? (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          This quote is finalized — options cannot be edited.
        </p>
      ) : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      {jobId && templates.length > 0 && !locked ? (
        <div className="flex flex-col gap-2 min-[375px]:flex-row min-[375px]:items-end">
          <label className="block flex-1 text-xs text-slate-400">
            Apply quote template (creates a new quote with copied prices)
            <select
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <option value="">Select template…</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busy || !templateId}
            onClick={() => void applyTemplate()}
            className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            Apply template
          </button>
        </div>
      ) : null}

      {optionBlocks.map((pos) => {
        const draft = drafts[pos];
        if (!draft) return null;
        const hasPersisted = Boolean(draft.id);
        const subtotal = estimateOptionSubtotal(draft.lines ?? []);

        return (
          <section key={pos} className="rounded-xl border border-white/10 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex-1 text-xs text-slate-400">
                Option {pos} name
                <input
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={draft.name ?? ''}
                  disabled={locked || disabled || busy}
                  onChange={(e) =>
                    setDrafts((d) => ({
                      ...d,
                      [pos]: { ...d[pos], name: e.target.value },
                    }))
                  }
                />
              </label>
              {!locked ? (
                <button
                  type="button"
                  disabled={busy || disabled}
                  className="rounded-full bg-cyan-500/20 px-3 py-2 text-xs font-semibold text-cyan-100"
                  onClick={() => void persistOption(pos)}
                >
                  {hasPersisted ? 'Update option' : 'Save option'}
                </button>
              ) : null}
            </div>
            <label className="mt-2 block text-xs text-slate-400">
              Summary (shown to customer)
              <textarea
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                rows={2}
                value={draft.summary ?? ''}
                disabled={locked || disabled || busy}
                onChange={(e) =>
                  setDrafts((d) => ({
                    ...d,
                    [pos]: { ...d[pos], summary: e.target.value },
                  }))
                }
              />
            </label>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-1 pr-2">Description</th>
                    <th className="py-1 pr-2">Qty</th>
                    <th className="py-1 pr-2">Unit $</th>
                    <th className="py-1 pr-2">Tax</th>
                    <th className="py-1 text-right">Line</th>
                    {!locked ? <th /> : null}
                  </tr>
                </thead>
                <tbody>
                  {(draft.lines ?? []).map((line, idx) => (
                    <tr key={line.id ?? idx} className="border-t border-white/5">
                      <td className="py-2 pr-2">
                        {locked ? (
                          line.description
                        ) : (
                          <div className="space-y-1">
                            <select
                              className="w-full rounded border border-white/10 bg-black/50 px-2 py-1 text-white"
                              value={line.priceItemId ?? ''}
                              disabled={busy || disabled}
                              onChange={(e) => {
                                const item = priceItems.find((p) => p.id === e.target.value);
                                setDrafts((d) => {
                                  const lines = [...(d[pos].lines ?? [])];
                                  const row = { ...lines[idx] };
                                  if (item) {
                                    row.priceItemId = item.id;
                                    row.description = item.name;
                                    row.unitPriceCents = item.unitPriceCents;
                                    row.taxable = item.taxable;
                                  } else {
                                    row.priceItemId = undefined;
                                  }
                                  lines[idx] = row;
                                  return { ...d, [pos]: { ...d[pos], lines } };
                                });
                              }}
                            >
                              <option value="">Pick price item…</option>
                              {priceItems.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({formatMoney(p.unitPriceCents)})
                                </option>
                              ))}
                            </select>
                            <input
                              className="w-full rounded border border-white/10 bg-black/50 px-2 py-1 text-white"
                              value={line.description}
                              disabled={busy || disabled}
                              onChange={(e) => {
                                setDrafts((d) => {
                                  const lines = [...(d[pos].lines ?? [])];
                                  lines[idx] = { ...lines[idx], description: e.target.value };
                                  return { ...d, [pos]: { ...d[pos], lines } };
                                });
                              }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-2">
                        {locked ? (
                          line.quantity
                        ) : (
                          <input
                            type="number"
                            min="0.01"
                            step="0.25"
                            className="w-16 rounded border border-white/10 bg-black/50 px-2 py-1 text-white"
                            value={line.quantity}
                            disabled={busy || disabled}
                            onChange={(e) => {
                              setDrafts((d) => {
                                const lines = [...(d[pos].lines ?? [])];
                                lines[idx] = {
                                  ...lines[idx],
                                  quantity: Number(e.target.value) || 0,
                                };
                                return { ...d, [pos]: { ...d[pos], lines } };
                              });
                            }}
                          />
                        )}
                      </td>
                      <td className="py-2 pr-2">
                        {locked ? (
                          formatMoney(line.unitPriceCents)
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="w-20 rounded border border-white/10 bg-black/50 px-2 py-1 text-white"
                            value={(line.unitPriceCents / 100).toFixed(2)}
                            disabled={busy || disabled}
                            onChange={(e) => {
                              setDrafts((d) => {
                                const lines = [...(d[pos].lines ?? [])];
                                lines[idx] = {
                                  ...lines[idx],
                                  unitPriceCents: Math.round(Number(e.target.value) * 100) || 0,
                                };
                                return { ...d, [pos]: { ...d[pos], lines } };
                              });
                            }}
                          />
                        )}
                      </td>
                      <td className="py-2 pr-2">
                        {locked ? (
                          line.taxable ? 'Yes' : 'No'
                        ) : (
                          <input
                            type="checkbox"
                            checked={line.taxable}
                            disabled={busy || disabled}
                            onChange={(e) => {
                              setDrafts((d) => {
                                const lines = [...(d[pos].lines ?? [])];
                                lines[idx] = { ...lines[idx], taxable: e.target.checked };
                                return { ...d, [pos]: { ...d[pos], lines } };
                              });
                            }}
                          />
                        )}
                      </td>
                      <td className="py-2 text-right font-mono text-slate-200">
                        {formatMoney(
                          line.lineTotalCents ?? estimateLineTotal(line),
                        )}
                      </td>
                      {!locked ? (
                        <td className="py-2 pl-2">
                          <button
                            type="button"
                            className="text-rose-300 underline"
                            disabled={busy || disabled || (draft.lines?.length ?? 0) <= 1}
                            onClick={() => {
                              setDrafts((d) => {
                                const lines = (d[pos].lines ?? []).filter((_, i) => i !== idx);
                                return {
                                  ...d,
                                  [pos]: { ...d[pos], lines: lines.length ? lines : [emptyLine()] },
                                };
                              });
                            }}
                          >
                            Remove
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!locked ? (
              <button
                type="button"
                className="mt-2 text-xs text-cyan-300 underline"
                disabled={busy || disabled}
                onClick={() =>
                  setDrafts((d) => ({
                    ...d,
                    [pos]: { ...d[pos], lines: [...(d[pos].lines ?? []), emptyLine()] },
                  }))
                }
              >
                Add line item
              </button>
            ) : null}
            <p className="mt-2 text-xs text-slate-500">
              Est. subtotal {formatMoney(subtotal)}
              {draft.totalCents != null && locked
                ? ` — customer total ${formatMoney(draft.totalCents)} (incl. tax)`
                : null}
            </p>
          </section>
        );
      })}

      <div className="flex flex-wrap gap-2">
        {!locked ? (
          <button
            type="button"
            disabled={busy || disabled}
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white"
            onClick={() => void presentQuote()}
          >
            Mark presented to customer
          </button>
        ) : null}
        {!locked && onApprovalLink ? (
          <button
            type="button"
            disabled={busy || disabled}
            className="rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-100"
            onClick={onApprovalLink}
          >
            Customer approval link
          </button>
        ) : null}
        {showCreateInvoice && onCreateInvoice ? (
          <button
            type="button"
            disabled={busy}
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white"
            onClick={onCreateInvoice}
          >
            Create invoice
          </button>
        ) : null}
      </div>
    </div>
  );
}