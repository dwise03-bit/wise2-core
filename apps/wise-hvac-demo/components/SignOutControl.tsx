'use client';

import { useEffect, useState } from 'react';
import { clearOfflineUserData, pendingQueueCount } from '@/lib/hvac-offline-store';
import { getOfflineScope } from '@/lib/hvac-offline-scope';

type SignedInUser = {
  name?: string | null;
  email?: string | null;
  firstName?: string | null;
};

function readUserCookie(): SignedInUser | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith('wise2_user='));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match.slice('wise2_user='.length))) as SignedInUser;
  } catch {
    return null;
  }
}

export function SignOutControl({
  user: initialUser,
  compact = false,
}: {
  user?: SignedInUser | null;
  compact?: boolean;
}) {
  const [user, setUser] = useState<SignedInUser | null>(initialUser ?? null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!initialUser) {
      setUser(readUserCookie());
    }
  }, [initialUser]);

  const label = user?.email || user?.name || user?.firstName || null;

  async function handleSignOut() {
    if (pending) return;
    const scope = getOfflineScope();
    if (scope) {
      const unsent = await pendingQueueCount(scope);
      if (unsent > 0) {
        const ok = window.confirm(
          `${unsent} offline change(s) have not synced yet. Sign out anyway? Unsent work will be removed from this device.`,
        );
        if (!ok) return;
      }
      await clearOfflineUserData(scope);
    }
    setPending(true);
    try {
      await fetch('/wise-hvac-demo/api/auth/logout', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
    } finally {
      window.location.assign('/wise-hvac-demo/signin');
    }
  }

  return (
    <div className={compact ? 'flex items-center gap-2 text-xs' : 'flex flex-wrap items-center gap-3 text-sm'}>
      {label ? (
        <span className="max-w-[200px] truncate text-slate-300" title={label}>
          {label}
        </span>
      ) : null}
      <button
        type="button"
        onClick={handleSignOut}
        disabled={pending}
        className={
          compact
            ? 'rounded border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50'
            : 'rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50'
        }
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
  );
}
