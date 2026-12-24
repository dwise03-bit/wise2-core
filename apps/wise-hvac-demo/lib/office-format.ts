export function formatMoney(cents: number | null | undefined): string {
  if (typeof cents !== 'number' || Number.isNaN(cents)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function formatWhen(iso: string | null | undefined): string {
  return formatDateTimeInTimeZone(iso);
}

/** Format an ISO instant in an IANA timezone (e.g. America/New_York). */
export function formatDateTimeInTimeZone(
  iso: string | null | undefined,
  timeZone?: string,
): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone ?? undefined,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function personName(parts: {
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
}): string {
  const personal = [parts.firstName, parts.lastName].filter(Boolean).join(' ');
  if (personal) return personal;
  if (parts.companyName) return parts.companyName;
  return '—';
}

export function orDash(value: string | null | undefined): string {
  if (value == null || value === '') return '—';
  return value;
}