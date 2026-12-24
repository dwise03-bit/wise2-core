'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';
import { formatMoney } from '@/lib/office-format';

export type PriceItemRow = {
  id: string;
  code?: string | null;
  name: string;
  description?: string | null;
  kind?: string;
  unitPriceCents: number;
  taxable?: boolean;
  active?: boolean;
};

const fieldClass =
  'mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white';

type Props = {
  initialItems: PriceItemRow[];
};

export function PriceItemsManager({ initialItems }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unitUsd, setUnitUsd] = useState('0.00');
  const [taxable, setTaxable] = useState(true);

  function resetForm() {
    setCode('');
    setName('');
    setDescription('');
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
    setUnitUsd((item.unitPriceCents / 100).toFixed(2));
    setTaxable(item.taxable ?? true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const unitPriceCents = Math.round(Number(unitUsd) * 100);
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

  async function deactivate(id: string) {
    setPending(true);
    setError(null);
    try {
      await suiteJson(`price-items/${id}`, { method: 'PATCH', body: { active: false } });
      setItems((prev) => prev.filter((row) => row.id !== id));
      if (editingId === id) resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not deactivate');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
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

      {(showCreate || editingId) ? (
        <form onSubmit={onSubmit} className="wise-panel space-y-3 p-5">
          <h3 className="text-sm font-semibold text-white">
            {editingId ? 'Edit price item' : 'Create price item'}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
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
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">
              Unit price (USD)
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

      <div className="wise-panel overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 bg-white/5 text-slate-300">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Taxable</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No active price items.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b border-white/5">
                  <td className="px-4 py-3 text-slate-400">{item.code ?? '—'}</td>
                  <td className="px-4 py-3 text-white">{item.name}</td>
                  <td className="px-4 py-3 text-cyan-100">{formatMoney(item.unitPriceCents)}</td>
                  <td className="px-4 py-3 text-slate-400">{item.taxable === false ? 'No' : 'Yes'}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="mr-3 text-xs text-cyan-200"
                      onClick={() => startEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-xs text-rose-300"
                      onClick={() => void deactivate(item.id)}
                      disabled={pending}
                    >
                      Deactivate
                    </button>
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