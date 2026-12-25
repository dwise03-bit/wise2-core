'use client';

import type { FieldJob } from './field-data';

const DB_NAME = 'wise-hvac-offline';
const STORE_JOBS = 'jobs';
const STORE_QUEUE = 'sync-queue';
const VERSION = 1;

type QueueItem = {
  id: string;
  userKey: string;
  state: 'waiting' | 'sent' | 'failed';
  method: string;
  path: string;
  body?: unknown;
  fileBase64?: string;
  fileName?: string;
  tag?: string;
  idempotencyKey: string;
  ifMatchUpdatedAt?: string;
  createdAt: string;
  error?: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_JOBS)) {
        db.createObjectStore(STORE_JOBS);
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const store = db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
        store.createIndex('userKey', 'userKey', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function offlineUserKey(userId: string, tenantId: string) {
  return `${tenantId}:${userId}`;
}

export async function saveCachedJobs(userKey: string, jobs: FieldJob[]) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_JOBS, 'readwrite');
    tx.objectStore(STORE_JOBS).put(jobs, userKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadCachedJobs(userKey: string): Promise<FieldJob[] | null> {
  const db = await openDb();
  const jobs = await new Promise<FieldJob[] | null>((resolve, reject) => {
    const tx = db.transaction(STORE_JOBS, 'readonly');
    const req = tx.objectStore(STORE_JOBS).get(userKey);
    req.onsuccess = () => resolve((req.result as FieldJob[] | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return jobs;
}

export async function clearOfflineUserData(userKey: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_JOBS, STORE_QUEUE], 'readwrite');
    tx.objectStore(STORE_JOBS).delete(userKey);
    const queue = tx.objectStore(STORE_QUEUE);
    const index = queue.index('userKey');
    const cursorReq = index.openCursor(IDBKeyRange.only(userKey));
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        queue.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listQueue(userKey: string): Promise<QueueItem[]> {
  const db = await openDb();
  const items = await new Promise<QueueItem[]>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readonly');
    const index = tx.objectStore(STORE_QUEUE).index('userKey');
    const req = index.getAll(userKey);
    req.onsuccess = () => resolve((req.result as QueueItem[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function pendingQueueCount(userKey: string) {
  const items = await listQueue(userKey);
  return items.filter((i) => i.state === 'waiting' || i.state === 'failed').length;
}

function uuid() {
  return crypto.randomUUID();
}

export async function enqueueMutation(
  userKey: string,
  input: Omit<QueueItem, 'id' | 'userKey' | 'state' | 'createdAt' | 'idempotencyKey'> & {
    idempotencyKey?: string;
  },
) {
  const item: QueueItem = {
    ...input,
    id: uuid(),
    userKey,
    state: 'waiting',
    idempotencyKey: input.idempotencyKey ?? uuid(),
    createdAt: new Date().toISOString(),
  };
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return item;
}

export async function updateQueueItem(userKey: string, id: string, patch: Partial<QueueItem>) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    const get = store.get(id);
    get.onsuccess = () => {
      const row = get.result as QueueItem | undefined;
      if (!row || row.userKey !== userKey) return;
      store.put({ ...row, ...patch });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function flushOfflineQueue(
  userKey: string,
  send: (item: QueueItem) => Promise<{ ok: boolean; conflict?: boolean; error?: string }>,
) {
  const items = await listQueue(userKey);
  for (const item of items) {
    if (item.state === 'sent') continue;
    await updateQueueItem(userKey, item.id, { state: 'waiting', error: undefined });
    const result = await send(item);
    if (result.ok) {
      await updateQueueItem(userKey, item.id, { state: 'sent' });
    } else {
      await updateQueueItem(userKey, item.id, {
        state: 'failed',
        error: result.conflict
          ? 'Server record changed. Review and retry.'
          : result.error ?? 'Sync failed',
      });
    }
  }
}

export type { QueueItem };