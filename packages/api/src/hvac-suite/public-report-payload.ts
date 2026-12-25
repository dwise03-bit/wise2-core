import { HvacReadingKind } from '@prisma/client';
import { readingKindLabel, checkResultPlain } from './reading-labels';

function scrubCustomerFacingDiagnosticText(text: string | null | undefined): string {
  if (!text) return '';
  return text.replace(/\s*\(calc [^)]+\)\.?/gi, '').trim();
}

export type ReadingSetRow = {
  kind?: string;
  mode?: string;
  source?: string;
  refrigerant?: string | null;
  capturedAt?: string | Date;
  suctionPsig?: number | null;
  liquidPsig?: number | null;
  suctionLineTempF?: number | null;
  liquidLineTempF?: number | null;
  returnDbF?: number | null;
  supplyDbF?: number | null;
  superheatF?: number | null;
  subcoolingF?: number | null;
  deltaTF?: number | null;
  checks?: { label: string; result: string; explanation?: string | null }[];
};

function fmtNum(n: number | null | undefined, unit: string): string | null {
  if (n === null || n === undefined) return null;
  return `${n} ${unit}`;
}

export function formatReadingSetForPublic(set: ReadingSetRow, timeZone: string) {
  const kind = set.kind ?? HvacReadingKind.OTHER;
  const when = set.capturedAt
    ? new Intl.DateTimeFormat('en-US', {
        timeZone,
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(set.capturedAt))
    : null;

  const measurements: { label: string; value: string }[] = [];
  const push = (label: string, value: string | null) => {
    if (value) measurements.push({ label, value });
  };

  if (set.refrigerant) {
    const label = String(set.refrigerant).replace(/_/g, '-');
    push('Refrigerant', label);
  }

  push('Suction pressure', fmtNum(set.suctionPsig, 'psig'));
  push('Liquid pressure', fmtNum(set.liquidPsig, 'psig'));
  push('Suction line temperature', fmtNum(set.suctionLineTempF, '°F'));
  push('Liquid line temperature', fmtNum(set.liquidLineTempF, '°F'));
  push('Return air', fmtNum(set.returnDbF, '°F'));
  push('Supply air', fmtNum(set.supplyDbF, '°F'));
  push('Superheat', fmtNum(set.superheatF, '°F'));
  push('Subcooling', fmtNum(set.subcoolingF, '°F'));
  push('Temperature drop (ΔT)', fmtNum(set.deltaTF, '°F'));

  const checks =
    set.checks?.map((c) => ({
      label: c.label,
      result: checkResultPlain(c.result),
      explanation: scrubCustomerFacingDiagnosticText(c.explanation) || undefined,
    })) ?? [];

  return {
    sectionTitle: readingKindLabel(kind as HvacReadingKind),
    capturedAtLabel: when,
    source:
      set.source === 'SIMULATED'
        ? 'Simulated (demo)'
        : set.source === 'MANUAL'
          ? 'Technician entry'
          : set.source
            ? String(set.source)
            : undefined,
    measurements,
    checks,
  };
}

export function buildPublicReportView(input: {
  jobNumber: number;
  customerName: string | null;
  serviceDate: string | null;
  customerSummary: string;
  recommendations: string;
  company: {
    displayName?: string | null;
    phone?: string | null;
    address?: string | null;
    email?: string | null;
    licenseNumber?: string | null;
  } | null;
  readingSets: ReadingSetRow[];
  approvedWork?: { optionName?: string; totalCents?: number } | null;
  invoice?: {
    invoiceNumber?: number;
    status?: string;
    totalCents?: number;
    paidCents?: number;
  } | null;
  timeZone: string;
}) {
  const readings = input.readingSets.map((s) => formatReadingSetForPublic(s, input.timeZone));

  const balance =
    input.invoice && input.invoice.totalCents != null && input.invoice.paidCents != null
      ? Math.max(0, input.invoice.totalCents - input.invoice.paidCents)
      : null;

  return {
    jobNumber: input.jobNumber,
    customerName: input.customerName,
    serviceDate: input.serviceDate,
    customerSummary: input.customerSummary,
    recommendations: input.recommendations,
    company: input.company,
    readings,
    approvedWork: input.approvedWork,
    invoice: input.invoice
      ? {
          ...input.invoice,
          balanceDueCents: balance,
        }
      : null,
    guidanceNote:
      'Guidance only. Follow the equipment data plate and manufacturer instructions. The technician makes the final call.',
  };
}