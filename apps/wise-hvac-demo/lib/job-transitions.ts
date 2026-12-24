/** Mirrors packages/api/src/hvac-suite/job-transitions.ts for office UI. */
export const HVAC_JOB_STATUSES = [
  'SCHEDULED',
  'DISPATCHED',
  'EN_ROUTE',
  'ON_SITE',
  'DIAGNOSING',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'COMPLETED',
  'INVOICED',
  'PAID',
  'CANCELLED',
] as const;

export type HvacJobStatus = (typeof HVAC_JOB_STATUSES)[number];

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

export function nextJobStatuses(current: string): HvacJobStatus[] {
  if (HVAC_JOB_STATUSES.includes(current as HvacJobStatus)) {
    return ALLOWED[current as HvacJobStatus];
  }
  return [];
}