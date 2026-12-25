'use client';

import { webBasePath } from './hvac-public';
import { suiteJson } from './suite-api';
import type { QueueItem } from './hvac-offline-store';

export async function dispatchQueueItem(item: QueueItem) {
  const headers: Record<string, string> = {
    'x-idempotency-key': item.idempotencyKey,
  };
  const basePath = webBasePath();

  if (item.path === 'field-reading' && item.method === 'POST') {
    try {
      const res = await fetch(`${basePath}/api/field/hvac-reading`, {
        method: 'POST',
        credentials: 'include',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(item.body),
      });
      if (res.status === 409) return { ok: false, conflict: true, error: 'conflict' };
      if (!res.ok) return { ok: false, error: await res.text() };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sync failed' };
    }
  }

  if (item.path.startsWith('jobs/') && item.method === 'PATCH') {
    try {
      await suiteJson(item.path, {
        method: 'PATCH',
        headers,
        body: { ...(item.body as object), ifMatchUpdatedAt: item.ifMatchUpdatedAt },
      });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      if (message.includes('409') || message.toLowerCase().includes('stale')) {
        return { ok: false, conflict: true, error: message };
      }
      return { ok: false, error: message };
    }
  }

  if (item.path.includes('/attachments') && item.method === 'POST' && item.fileBase64) {
    try {
      const blob = await (await fetch(item.fileBase64)).blob();
      const form = new FormData();
      form.append('file', blob, item.fileName ?? 'photo.jpg');
      form.append('tag', item.tag ?? 'OTHER');
      const res = await fetch(`${basePath}/api/suite/${item.path}`, {
        method: 'POST',
        headers,
        body: form,
        credentials: 'include',
      });
      if (res.status === 409) return { ok: false, conflict: true };
      if (!res.ok) return { ok: false, error: await res.text() };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Upload failed' };
    }
  }

  return { ok: false, error: 'Unsupported offline operation' };
}