import { Injectable } from '@nestjs/common';
import {
  HvacInvoiceStatus,
  HvacJobStatus,
  HvacQuoteStatus,
  LeadStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';

@Injectable()
export class HvacDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(tenantId: string) {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const [
      leadsNew,
      jobsActive,
      quotesOpen,
      estimatesOpenCents,
      cashCollectedMonthCents,
      invoicesOpenCents,
    ] = await Promise.all([
      this.prisma.lead.count({
        where: withTenant(tenantId, { status: LeadStatus.NEW }),
      }),
      this.prisma.hvacJob.count({
        where: withTenant(tenantId, {
          status: {
            in: [
              HvacJobStatus.SCHEDULED,
              HvacJobStatus.DISPATCHED,
              HvacJobStatus.EN_ROUTE,
              HvacJobStatus.ON_SITE,
              HvacJobStatus.DIAGNOSING,
              HvacJobStatus.QUOTED,
              HvacJobStatus.APPROVED,
              HvacJobStatus.IN_REPAIR,
            ],
          },
        }),
      }),
      this.prisma.hvacQuote.count({
        where: withTenant(tenantId, {
          status: { in: [HvacQuoteStatus.DRAFT, HvacQuoteStatus.PRESENTED] },
        }),
      }),
      this.prisma.hvacQuoteOption.aggregate({
        where: {
          tenantId,
          quote: {
            tenantId,
            status: { in: [HvacQuoteStatus.DRAFT, HvacQuoteStatus.PRESENTED] },
          },
        },
        _sum: { totalCents: true },
      }),
      this.prisma.hvacPayment.aggregate({
        where: withTenant(tenantId, { receivedAt: { gte: monthStart } }),
        _sum: { amountCents: true },
      }),
      this.prisma.hvacInvoice.aggregate({
        where: withTenant(tenantId, {
          status: {
            in: [HvacInvoiceStatus.DRAFT, HvacInvoiceStatus.SENT, HvacInvoiceStatus.PART_PAID],
          },
        }),
        _sum: { totalCents: true },
      }),
    ]);

    const paidMonth = cashCollectedMonthCents._sum.amountCents ?? 0;
    const openEstimates = estimatesOpenCents._sum.totalCents ?? 0;
    const openInvoiceBalance = invoicesOpenCents._sum?.totalCents ?? 0;

    return {
      leadsNew,
      jobsInProgress: jobsActive,
      openEstimatesCount: quotesOpen,
      openEstimatesCents: openEstimates,
      cashCollectedMonthCents: paidMonth,
      openInvoicesCents: openInvoiceBalance,
      computedAt: now.toISOString(),
    };
  }
}