import { Injectable } from '@nestjs/common';
import { HvacQuoteStatus, LeadStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import {
  JOB_STATUS_IN_PROGRESS,
  JOB_STATUS_SCHEDULED_ONLY,
  startOfMonthInTimeZone,
  sumOpenEstimateUpToCents,
  sumOpenInvoiceBalanceCents,
} from '../hvac-dashboard.metrics';
import { HvacNumberingService } from './numbering.service';

const DEFAULT_TIMEZONE = 'America/New_York';

@Injectable()
export class HvacDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly numbering: HvacNumberingService,
  ) {}

  async getStats(tenantId: string) {
    const now = new Date();
    const settings = await this.numbering.ensureSettings(tenantId);
    const timeZone = (settings as { timeZone?: string }).timeZone ?? DEFAULT_TIMEZONE;
    const monthStart = startOfMonthInTimeZone(now, timeZone);

    const [
      leadsNew,
      jobsScheduled,
      jobsInProgress,
      openQuotes,
      openInvoices,
      paymentsMonth,
    ] = await Promise.all([
      this.prisma.lead.count({
        where: withTenant(tenantId, { status: LeadStatus.NEW }),
      }),
      this.prisma.hvacJob.count({
        where: withTenant(tenantId, { status: { in: [...JOB_STATUS_SCHEDULED_ONLY] } }),
      }),
      this.prisma.hvacJob.count({
        where: withTenant(tenantId, { status: { in: [...JOB_STATUS_IN_PROGRESS] } }),
      }),
      this.prisma.hvacQuote.findMany({
        where: withTenant(tenantId, {
          status: { in: [HvacQuoteStatus.DRAFT, HvacQuoteStatus.PRESENTED] },
        }),
        select: { status: true, options: { select: { totalCents: true } } },
      }),
      this.prisma.hvacInvoice.findMany({
        where: withTenant(tenantId, {}),
        select: { status: true, totalCents: true, paidCents: true },
      }),
      this.prisma.hvacPayment.aggregate({
        where: withTenant(tenantId, { receivedAt: { gte: monthStart } }),
        _sum: { amountCents: true },
      }),
    ]);

    return {
      leadsNew,
      jobsScheduled,
      jobsInProgress,
      openEstimatesCount: openQuotes.length,
      openEstimatesUpToCents: sumOpenEstimateUpToCents(openQuotes),
      cashCollectedMonthCents: paymentsMonth._sum.amountCents ?? 0,
      openInvoicesCents: sumOpenInvoiceBalanceCents(openInvoices),
      companyTimeZone: timeZone,
      computedAt: now.toISOString(),
    };
  }
}