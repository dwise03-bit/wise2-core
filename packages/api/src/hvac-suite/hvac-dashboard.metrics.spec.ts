import {
  HvacInvoiceStatus,
  HvacJobStatus,
  HvacQuoteStatus,
} from '@prisma/client';
import {
  sumOpenEstimateUpToCents,
  sumOpenInvoiceBalanceCents,
  startOfMonthInTimeZone,
} from './hvac-dashboard.metrics';

describe('sumOpenEstimateUpToCents', () => {
  it('uses max option per quote, not sum of all options', () => {
    const total = sumOpenEstimateUpToCents([
      {
        status: HvacQuoteStatus.PRESENTED,
        options: [
          { totalCents: 16050 },
          { totalCents: 23540 },
          { totalCents: 48150 },
        ],
      },
    ]);
    expect(total).toBe(48150);
  });

  it('ignores approved quotes', () => {
    const total = sumOpenEstimateUpToCents([
      {
        status: HvacQuoteStatus.APPROVED,
        options: [{ totalCents: 99999 }],
      },
    ]);
    expect(total).toBe(0);
  });
});

describe('sumOpenInvoiceBalanceCents', () => {
  it('subtracts payments from total for sent invoices', () => {
    const balance = sumOpenInvoiceBalanceCents([
      {
        status: HvacInvoiceStatus.PART_PAID,
        totalCents: 10000,
        paidCents: 4000,
      },
      {
        status: HvacInvoiceStatus.SENT,
        totalCents: 5000,
        paidCents: 0,
      },
    ]);
    expect(balance).toBe(11000);
  });

  it('excludes draft invoices', () => {
    const balance = sumOpenInvoiceBalanceCents([
      {
        status: HvacInvoiceStatus.DRAFT,
        totalCents: 20000,
        paidCents: 0,
      },
    ]);
    expect(balance).toBe(0);
  });
});

describe('startOfMonthInTimeZone', () => {
  it('uses America/New_York month boundary, not UTC', () => {
    // 2026-01-01 03:00 UTC is still 2025-12-31 evening in New York — MTD should be Dec in NY if we passed that instant... 
    // For Jan 15 noon UTC, month start should be Jan 1 midnight NY (EST)
    const janMid = startOfMonthInTimeZone(new Date('2026-01-15T17:00:00.000Z'), 'America/New_York');
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
    }).format(janMid);
    expect(formatted).toMatch(/January/);
    expect(formatted).toMatch(/1/);
  });
});

describe('job status buckets', () => {
  it('scheduled is separate from in progress', () => {
    expect(HvacJobStatus.SCHEDULED).toBe('SCHEDULED');
    expect(HvacJobStatus.DISPATCHED).toBe('DISPATCHED');
  });
});