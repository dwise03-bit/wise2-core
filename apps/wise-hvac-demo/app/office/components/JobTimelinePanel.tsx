'use client';

import { useEffect, useState } from 'react';
import { suiteJson } from '@/lib/suite-api';

type TimelineRow = {
  id: string;
  action: string;
  createdAt: string;
  actorUserId?: string | null;
  detail?: Record<string, unknown> | null;
};

export function JobTimelinePanel({ jobId }: { jobId: string }) {
  const [rows, setRows] = useState<TimelineRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    suiteJson<TimelineRow[]>(`jobs/${jobId}/timeline`)
      .then(setRows)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load timeline'));
  }, [jobId]);

  if (error) return <p className="text-sm text-rose-300">{error}</p>;
  if (rows.length === 0) return <p className="text-sm text-slate-500">No timeline events yet.</p>;

  return (
    <ol className="space-y-3 border-l border-white/10 pl-4">
      {rows.map((row) => (
        <li key={row.id} className="relative text-sm">
          <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-cyan-400" />
          <p className="font-medium text-white">{formatAction(row.action)}</p>
          <p className="text-xs text-slate-400">
            {new Date(row.createdAt).toLocaleString()}
            {row.actorUserId ? ` · ${row.actorUserId.slice(0, 8)}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}

function formatAction(action: string) {
  return action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}