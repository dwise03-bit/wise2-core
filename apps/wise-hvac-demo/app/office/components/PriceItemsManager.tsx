'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson, suiteProxyUrl } from '@/lib/suite-api';
import { formatMoney } from '@/lib/office-format';

export type PriceItemRow = {
  id: string;
  code?: string | null;
  name: string;
  description?: string | null;
  category?: string | null;
  kind?: string;
  unitCostCents?: number;
  unitPriceCents: number;
  taxable?: boolean;
  active?: boolean;
};

const KINDS = ['PART', 'LABOR', 'FLAT_RATE'] as const;

const fieldClass =
  'mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white';

type Props = {
  initialItems: PriceItemRow[];
};

type ImportPreview = {
  rows: unknown[];
  errors: { row: number; message: string }[];
};

export function PriceItemsManager({ initialItems }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importCsv, setImportCsv] = useState('');
  const [toast, setMessageToast] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]>('PART');
  const [costUsd, setCostUsd] = useState('');
  const [unitUsd, setUnitUsd] = useState('0.00');
  const [taxable, setTaxable] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (includeArchived) qs.set('includeArchived', 'true');
      const path = `price-items${qs.toString() ? `?${qs}` : ''}`;
      suiteJson<PriceItemRow[]>(path)
        .then(setItems)
        .catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, includeArchived]);

  const visibleItems = useMemo(
    () => items.filter((row) => includeArchived || row.active !== false),
    [items, includeArchived],
  );

  function resetForm() {
    setCode('');
    setName('');
    setDescription('');
    setCategory('');
    setKind('PART');
    setCostUsd('');
    setUnitUsd('0.00');
    setTaxable(true);
    setEditingId(null);
    setShowCreate(false);
  }

  function startEdit(item: PriceItemRow) {
    setEditingId(item.id);
    setShowCreate(false);
    setCode(item.code ?? '');
    setName(item.name);
    setDescription(item.description ?? '');
    setCategory(item.category ?? '');
    setKind((item.kind as (typeof KINDS)[number]) ?? 'PART');
    setCostUsd(
      typeof item.unitCostCents === 'number' ? (item.unitCostCents / 100).toFixed(2) : '',
    );
    setUnitUsd((item.unitPriceCents / 100).toFixed(2));
    setTaxable(item.taxable ?? true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const unitPriceCents = Math.round(Number(unitUsd) * 100);
    const unitCostCents =
      costUsd.trim() === '' ? undefined : Math.round(Number(costUsd) * 100);
    if (!name.trim() || !Number.isFinite(unitPriceCents) || unitPriceCents < 0) {
      setError('Name and unit price are required.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      const body = {
        code: code.trim() || undefined,
        name: name.trim(),
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        kind,
        unitCostCents,
        unitPriceCents,
        taxable,
      };
      if (editingId) {
        const updated = await suiteJson<PriceItemRow>(`price-items/${editingId}`, {
          method: 'PATCH',
          body,
        });
        setItems((prev) => prev.map((row) => (row.id === editingId ? { ...row, ...updated } : row)));
      } else {
        const created = await suiteJson<PriceItemRow>('price-items', { method: 'POST', body });
        setItems((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      }
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setPending(false);
    }
  }

  async function archive(id: string) {
    setPending(true);
    setError(null);
    try {
      await suiteJson(`price-items/${id}`, { method: 'PATCH', body: { active: false } });
      setItems((prev) =>
        includeArchived
          ? prev.map((row) => (row.id === id ? { ...row, active: false } : row))
          : prev.filter((row) => row.id !== id),
      );
      if (editingId === id) resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not archive');
    } finally {
      setPending(false);
    }
  }

  async function onPickCsv(file: File | null) {
    if (!file) return;
    const csv = await file.text();
    setImportCsv(csv);
    setPending(true);
    try {
      const preview = await suiteJson<ImportPreview>('price-items/import/validate', {
        method: 'POST',
        body: { csv },
      });
      setImportPreview(preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV validation failed');
      setImportPreview(null);
    } finally {
      setPending(false);
    }
  }

  async function commitImport() {
    if (!importCsv) return;
    setPending(true);
    try {
      const result = await suiteJson<{ created: number }>('price-items/import', {
        method: 'POST',
        body: { csv: importCsv, mode: 'append' },
      });
      setImportPreview(null);
      setImportCsv('');
      setMessageToast(`Imported ${result.created} row(s).`);
      const fresh = await suiteJson<PriceItemRow[]>('price-items');
      setItems(fresh);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {toast ? <p className="text-sm text-emerald-300">{toast}</p> : null}
      <div className="flex flex-col gap-3 min-[375px]:flex-row min-[375px]:flex-wrap min-[375px]:items-end">
        <label className="block flex-1 text-xs text-slate-400">
          Search
          <input className={fieldClass} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
          />
          Show archived
        </label>
        <a
          href={suiteProxyUrl('price-items/export.csv')}
          className="rounded-full border border-white/20 px-4 py-2 text-center text-xs font-medium text-slate-200"
        >
          Export CSV
        </a>
        <label className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-slate-200">
          Import CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => void onPickCsv(e.target.files?.[0] ?? null)}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          New price item
        </button>
      </div>

      {importPreview ? (
        <div className="wise-panel space-y-3 p-5 text-sm">
          <p className="text-white">
            Preview: {importPreview.rows.length} valid row(s), {importPreview.errors.length} error(s)
          </p>
          {importPreview.errors.slice(0, 8).map((err) => (
            <p key={`${err.row}-${err.message}`} className="text-rose-300">
              Row {err.row}: {err.message}
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || importPreview.rows.length === 0 || importPreview.errors.length > 0}
              onClick={() => void commitImport()}
              className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"
            >
              Save import
            </button>
            <button
              type="button"
              className="text-xs text-slate-400"
              onClick={() => {
                setImportPreview(null);
                setImportCsv('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {(showCreate || editingId) ? (
        <form onSubmit={onSubmit} className="wise-panel space-y-3 p-5">
          <h3 className="text-sm font-semibold text-white">
            {editingId ? 'Edit price item' : 'Create price item'}
          </h3>
          <div className="grid gap-3 min-[375px]:grid-cols-2">
            <label className="text-xs text-slate-400">
              Code / SKU
              <input className={fieldClass} value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            <label className="text-xs text-slate-400">
              Name
              <input
                className={fieldClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          </div>
          <label className="block text-xs text-slate-400">
            Description
            <input
              className={fieldClass}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="grid gap-3 min-[375px]:grid-cols-3">
            <label className="text-xs text-slate-400">
              Category
              <input className={fieldClass} value={category} onChange={(e) => setCategory(e.target.value)} />
            </label>
            <label className="text-xs text-slate-400">
              Kind
              <select
                className={fieldClass}
                value={kind}
                onChange={(e) => setKind(e.target.value as (typeof KINDS)[number])}
              >
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400">
              Cost (USD)
              <input
                type="number"
                step="0.01"
                min="0"
                className={fieldClass}
                value={costUsd}
                onChange={(e) => setCostUsd(e.target.value)}
              />
            </label>
          </div>
          <div className="grid gap-3 min-[375px]:grid-cols-2">
            <label className="text-xs text-slate-400">
              Price (USD)
              <input
                type="number"
                step="0.01"
                min="0"
                className={fieldClass}
                value={unitUsd}
                onChange={(e) => setUnitUsd(e.target.value)}
              />
            </label>
            <label className="flex items-end gap-2 text-xs text-slate-400">
              <input type="checkbox" checked={taxable} onChange={(e) => setTaxable(e.target.checked)} />
              Taxable
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
            >
              {pending ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={resetForm} className="rounded-full px-4 py-2 text-xs text-slate-300">
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="wise-panel overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-white/10 bg-white/5 text-slate-300">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Kind</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {visibleItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  Your price book is empty. Add items or import a CSV.
                </td>
              </tr>
            ) : (
              visibleItems.map((item) => (
                <tr key={item.id} className="border-b border-white/5">
                  <td className="px-4 py-3 text-slate-400">{item.code ?? '—'}</td>
                  <td className="px-4 py-3 text-white">
                    {item.name}
                    {item.active === false ? (
                      <span className="ml-2 text-[10px] uppercase text-slate-500">archived</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-slate-400">{item.kind ?? 'PART'}</td>
                  <td className="px-4 py-3 text-cyan-100">{formatMoney(item.unitPriceCents)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      className="mr-3 text-xs text-cyan-200"
                      onClick={() => startEdit(item)}
                    >
                      Edit
                    </button>
                    {item.active !== false ? (
                      <button
                        type="button"
                        className="text-xs text-rose-300"
                        onClick={() => void archive(item.id)}
                        disabled={pending}
                      >
                        Archive
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}