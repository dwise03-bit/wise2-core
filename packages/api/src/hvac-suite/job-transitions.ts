import { BadRequestException } from '@nestjs/common';
import { HvacJobStatus } from '@prisma/client';

const ALLOWED: Record<HvacJobStatus, HvacJobStatus[]> = {
  SCHEDULED: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['EN_ROUTE', 'SCHEDULED', 'CANCELLED'],
  EN_ROUTE: ['ON_SITE', 'DISPATCHED', 'CANCELLED'],
  ON_SITE: ['DIAGNOSING', 'EN_ROUTE', 'CANCELLED'],
  DIAGNOSING: ['QUOTED', 'COMPLETED', 'ON_SITE', 'CANCELLED'],
  QUOTED: ['APPROVED', 'DIAGNOSING', 'CANCELLED'],
  APPROVED: ['IN_REPAIR', 'QUOTED', 'CANCELLED'],
  IN_REPAIR: ['COMPLETED', 'APPROVED', 'CANCELLED'],
  COMPLETED: ['INVOICED', 'IN_REPAIR'],
  INVOICED: ['PAID', 'COMPLETED'],
  PAID: [],
  CANCELLED: [],
};

export function assertJobStatusTransition(from: HvacJobStatus, to: HvacJobStatus): void {
  if (from === to) return;
  const next = ALLOWED[from];
  if (!next?.includes(to)) {
    throw new BadRequestException(`Cannot transition job status from ${from} to ${to}`);
  }
}