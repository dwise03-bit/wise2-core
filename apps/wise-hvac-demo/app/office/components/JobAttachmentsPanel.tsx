'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { suiteJson, suiteProxyUrl } from '@/lib/suite-api';

type Attachment = {
  id: string;
  tag: string;
  kind: string;
  includeOnCustomerReport: boolean;
  createdAt: string;
  sizeBytes: number;
};

const TAGS = ['BEFORE', 'AFTER', 'NAMEPLATE', 'PROBLEM', 'OTHER'] as const;

export function JobAttachmentsPanel({ jobId }: { jobId: string }) {
  const [rows, setRows] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await suiteJson<Attachment[]>(`jobs/${jobId}/attachments`);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load photos');
    }
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem('file') as HTMLInputElement;
    const tagInput = form.elements.namedItem('tag') as HTMLSelectElement;
    const file = fileInput.files?.[0];
    if (!file) return;
    setPending(true);
    setError(null);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('tag', tagInput.value);
      const res = await fetch(suiteProxyUrl(`jobs/${jobId}/attachments`), {
        method: 'POST',
        body,
        credentials: 'include',
        headers: { 'x-idempotency-key': crypto.randomUUID() },
      });
      if (!res.ok) throw new Error(await res.text());
      fileInput.value = '';
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setPending(false);
    }
  }

  async function toggleReport(id: string, includeOnCustomerReport: boolean) {
    setPending(true);
    try {
      await suiteJson(`jobs/${jobId}/attachments/${id}`, {
        method: 'PATCH',
        body: { includeOnCustomerReport },
      });
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, includeOnCustomerReport } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setPending(false);
    }
  }

  function thumbUrl(id: string) {
    return `${suiteProxyUrl(`jobs/${jobId}/attachments/${id}/content`)}?variant=thumb`;
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onUpload} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1 text-xs text-slate-400">
          Photo or PDF
          <input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
            className="mt-1 w-full text-sm text-slate-200"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Tag
          <select
            name="tag"
            defaultValue="BEFORE"
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white"
          >
            {TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
        >
          Upload
        </button>
      </form>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <div className="grid grid-cols-2 gap-3 min-[375px]:grid-cols-3">
        {rows.map((row) => (
          <div key={row.id} className="wise-panel overflow-hidden p-2">
            {row.kind === 'PHOTO' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbUrl(row.id)} alt="" className="aspect-square w-full rounded-lg object-cover" />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-lg bg-white/5 text-xs text-slate-400">
                PDF
              </div>
            )}
            <p className="mt-2 text-[11px] text-slate-400">{row.tag}</p>
            <label className="mt-1 flex items-center gap-2 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={row.includeOnCustomerReport}
                onChange={(e) => void toggleReport(row.id, e.target.checked)}
                disabled={pending}
              />
              On customer report
            </label>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="col-span-full text-sm text-slate-500">No photos uploaded yet.</p>
        ) : null}
      </div>
    </div>
  );
}