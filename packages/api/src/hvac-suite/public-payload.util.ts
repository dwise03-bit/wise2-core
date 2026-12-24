import { HvacCustomer, HvacLocation } from '@prisma/client';

export function publicCustomerLabel(customer: Pick<HvacCustomer, 'firstName' | 'lastName'> | null) {
  if (!customer) return 'Customer';
  return `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim() || 'Customer';
}

export function publicLocationSummary(
  location: Pick<HvacLocation, 'city' | 'state' | 'postalCode'> | null,
) {
  if (!location) return null;
  return [location.city, location.state, location.postalCode].filter(Boolean).join(', ');
}

export function publicReportJobSlice(job: {
  jobNumber: number;
  customer: Pick<HvacCustomer, 'firstName' | 'lastName'> | null;
  location: Pick<HvacLocation, 'city' | 'state'> | null;
}) {
  return {
    jobNumber: job.jobNumber,
    customerName: publicCustomerLabel(job.customer),
    serviceArea: job.location ? [job.location.city, job.location.state].filter(Boolean).join(', ') : null,
  };
}