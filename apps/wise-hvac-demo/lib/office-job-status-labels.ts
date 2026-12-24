/** Plain labels for API / Prisma HVAC job statuses (office UI). */
export const OFFICE_JOB_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  DISPATCHED: 'Dispatched',
  EN_ROUTE: 'En route',
  ON_SITE: 'On site',
  DIAGNOSING: 'Diagnosing',
  QUOTED: 'Quoted',
  APPROVED: 'Approved',
  IN_REPAIR: 'In repair',
  COMPLETED: 'Completed',
  INVOICED: 'Invoiced',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

export const OFFICE_INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  PART_PAID: 'Partially paid',
  PAID: 'Paid',
  VOID: 'Void',
};

export function officeJobStatusLabel(status: string): string {
  return OFFICE_JOB_STATUS_LABELS[status] ?? status.replace(/_/g, ' ').toLowerCase();
}

export function officeInvoiceStatusLabel(status: string): string {
  return OFFICE_INVOICE_STATUS_LABELS[status] ?? officeJobStatusLabel(status);
}

export const OFFICE_LEAD_STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  WON: 'Won',
  LOST: 'Lost',
};

export const OFFICE_QUOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PRESENTED: 'Presented',
  APPROVED: 'Approved',
  DECLINED: 'Declined',
  EXPIRED: 'Expired',
};

export function officeLeadStatusLabel(status: string): string {
  return OFFICE_LEAD_STATUS_LABELS[status] ?? officeJobStatusLabel(status);
}

export function officeQuoteStatusLabel(status: string): string {
  return OFFICE_QUOTE_STATUS_LABELS[status] ?? officeJobStatusLabel(status);
}