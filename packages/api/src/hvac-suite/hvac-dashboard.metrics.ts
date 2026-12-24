import { HvacInvoiceStatus, HvacJobStatus, HvacQuoteStatus } from '@prisma/client';

/** Start of calendar month in IANA timezone (e.g. America/New_York). */
export function startOfMonthInTimeZone(now: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  if (!year || !month) {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  }
  // Iterative UTC guess until local Y/M/D matches month start in target TZ.
  let guess = new Date(Date.UTC(year, month - 1, 1, 12, 0, 0));
  for (let i = 0; i < 48; i++) {
    const local = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(guess);
    const ly = Number(local.find((p) => p.type === 'year')?.value);
    const lm = Number(local.find((p) => p.type === 'month')?.value);
    const ld = Number(local.find((p) => p.type === 'day')?.value);
    const lh = Number(local.find((p) => p.type === 'hour')?.value);
    if (ly === year && lm === month && ld === 1 && lh === 0) {
      return guess;
    }
    if (ld > 1 || lm !== month) {
      guess = new Date(guess.getTime() - 60 * 60 * 1000);
    } else if (ld < 1) {
      guess = new Date(guess.getTime() + 60 * 60 * 1000);
    } else if (lh > 0) {
      guess = new Date(guess.getTime() - lh * 60 * 60 * 1000);
    } else {
      guess = new Date(guess.getTime() - 60 * 60 * 1000);
    }
  }
  return new Date(Date.UTC(year, month - 1, 1));
}

/** Sum the highest-priced option per open quote (customer picks one). */
export function sumOpenEstimateUpToCents(
  quotes: { status: HvacQuoteStatus; options: { totalCents: number }[] }[],
): number {
  const open = new Set<HvacQuoteStatus>([HvacQuoteStatus.DRAFT, HvacQuoteStatus.PRESENTED]);
  let sum = 0;
  for (const q of quotes) {
    if (!open.has(q.status) || q.options.length === 0) continue;
    sum += Math.max(...q.options.map((o) => o.totalCents));
  }
  return sum;
}

/** Balance still owed on issued invoices (excludes draft). */
export function sumOpenInvoiceBalanceCents(
  invoices: { status: HvacInvoiceStatus; totalCents: number; paidCents: number }[],
): number {
  const owed = new Set<HvacInvoiceStatus>([
    HvacInvoiceStatus.SENT,
    HvacInvoiceStatus.PART_PAID,
  ]);
  return invoices
    .filter((inv) => owed.has(inv.status))
    .reduce((acc, inv) => acc + Math.max(0, inv.totalCents - inv.paidCents), 0);
}

export const JOB_STATUS_SCHEDULED_ONLY = [HvacJobStatus.SCHEDULED] as const;

export const JOB_STATUS_IN_PROGRESS = [
  HvacJobStatus.DISPATCHED,
  HvacJobStatus.EN_ROUTE,
  HvacJobStatus.ON_SITE,
  HvacJobStatus.DIAGNOSING,
  HvacJobStatus.QUOTED,
  HvacJobStatus.APPROVED,
  HvacJobStatus.IN_REPAIR,
] as const;