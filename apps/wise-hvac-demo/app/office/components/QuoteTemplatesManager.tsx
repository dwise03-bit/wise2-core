'use client';

import { FormEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { suiteJson } from '@/lib/suite-api';
import { formatMoney } from '@/lib/office-format';

export type QuoteTemplateRow = {
  id: string;
  name: string;
  description?: string | null;
  active?: boolean;
  options?: {
    position: number;
    name: string;
    lines?: { priceItemId?: string; description: string; quantity: number }[];
  }[];
};

type PriceItem = { id: string; name: string; unitPriceCents: number };

const fieldClass =
  'mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white';

type Props = { initialTemplates: QuoteTemplateRow[]; priceItems: PriceItem[] };

const POSITIONS = [
  { position: 1, label: 'Good' },
  { position: 2, label: 'Better' },
  { position: 3, label: 'Best' },
] as const;

export function QuoteTemplatesManager({ initialTemplates, priceItems }: Props) {
  const router = useRouter();
  const [templates, setTemplates] = useState(initialTemplates);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selections, setSelections] = useState<Record<number, string>>({ 1: '', 2: '', 3: '' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((t) => t.name.toLowerCase().includes(q));
  }, [templates, search]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Template name is required.');
      return;
    }
    const options = POSITIONS.map(({ position, label }) => {
      const priceItemId = selections[position];
      const item = priceItems.find((p) => p.id === priceItemId);
      return {
        position,
        name: label,
        lines: item
          ? [{ priceItemId: item.id, description: item.name, quantity: 1 }]
          : [],
      };
    }).filter((opt) => opt.lines.length > 0);

    if (options.length === 0) {
      setError('Pick at least one price book item for a tier.');
      return;
    }

    setPending(true);
    setError(null);
    try {
      const created = await suiteJson<QuoteTemplateRow>('quote-templates', {
        method: 'POST',
        body: { name: name.trim(), description: description.trim() || undefined, options },
      });
      setTemplates((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
      setDescription('');
      setSelections({ 1: '', 2: '', 3: '' });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save template');
    } finally {
      setPending(false);
    }
  }

  async function archiveTemplate(id: string) {
    setPending(true);
    try {
      await suiteJson(`quote-templates/${id}`, { method: 'PATCH', body: { active: false } });
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <label className="block max-w-md text-sm text-slate-400">
        Search templates
        <input className={fieldClass} value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>

      <form onSubmit={onCreate} className="wise-panel space-y-4 p-5">
        <h3 className="text-sm font-semibold text-white">New good / better / best template</h3>
        <label className="block text-xs text-slate-400">
          Name
          <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="block text-xs text-slate-400">
          Description
          <input className={fieldClass} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="grid gap-3 min-[375px]:grid-cols-3">
          {POSITIONS.map(({ position, label }) => (
            <label key={position} className="text-xs text-slate-400">
              {label} tier — price book item
              <select
                className={fieldClass}
                value={selections[position]}
                onChange={(e) => setSelections((s) => ({ ...s, [position]: e.target.value }))}
              >
                <option value="">— none —</option>
                {priceItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({formatMoney(item.unitPriceCents)})
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
        >
          Save template
        </button>
      </form>

      <div className="wise-panel divide-y divide-white/10">
        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No quote templates yet.</p>
        ) : (
          filtered.map((template) => (
            <div key={template.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div>
                <p className="font-medium text-white">{template.name}</p>
                {template.description ? (
                  <p className="text-sm text-slate-400">{template.description}</p>
                ) : null}
                <ul className="mt-2 text-xs text-slate-500">
                  {template.options?.map((opt) => (
                    <li key={opt.position}>
                      {opt.name}: {opt.lines?.length ?? 0} line(s)
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                className="text-xs text-rose-300"
                disabled={pending}
                onClick={() => void archiveTemplate(template.id)}
              >
                Archive
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}