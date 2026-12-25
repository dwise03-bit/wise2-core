'use client';

type WiseUser = { id?: string; email?: string };

export function readWiseUserClient(): WiseUser | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((row) => row.startsWith('wise2_user='));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match.slice('wise2_user='.length))) as WiseUser;
  } catch {
    return null;
  }
}

/** Scope cached jobs and sync queue to one signed-in user on this device. */
export function getOfflineScope(): string | null {
  const user = readWiseUserClient();
  const id = user?.id?.trim();
  const email = user?.email?.trim();
  if (!id && !email) return null;
  return `${id ?? email}:${email ?? id}`;
}