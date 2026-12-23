/**
 * Placeholder exports — replaced when `cursor/hvac-refrigerant-data-fix` merges.
 * Suite code must import only from this package (never apps/wise-hvac-demo refrigerant-pt).
 */
export type Refrigerant = 'R-410A' | 'R-32' | 'R-454B' | 'R-407C' | 'R-22' | 'R-134a';

export const REFRIGERANTS: Refrigerant[] = ['R-410A', 'R-32', 'R-454B', 'R-407C', 'R-22', 'R-134a'];

export const PT_DATA_VERSION = 'pending-refrigerant-pr';

export type PtResult = { value: number | null; reason?: string };

const pending = (): PtResult => ({
  value: null,
  reason: 'PT data package not merged yet (cursor/hvac-refrigerant-data-fix)',
});

export function dewSaturationF(_refrigerant: Refrigerant, _psig: number): PtResult {
  return pending();
}

export function bubbleSaturationF(_refrigerant: Refrigerant, _psig: number): PtResult {
  return pending();
}

export function superheatF(
  _refrigerant: Refrigerant,
  _suctionPsig: number,
  _suctionLineF: number,
): PtResult {
  return pending();
}

export function subcoolingF(
  _refrigerant: Refrigerant,
  _liquidPsig: number,
  _liquidLineF: number,
): PtResult {
  return pending();
}

/** Maps Prisma enum values to package refrigerant names. */
export function mapPrismaRefrigerant(value: string | null | undefined): Refrigerant | null {
  if (!value) return null;
  const map: Record<string, Refrigerant> = {
    R_410A: 'R-410A',
    R_22: 'R-22',
    R_32: 'R-32',
    R_134a: 'R-134a',
    R_454B: 'R-454B',
    R_407C: 'R-407C',
  };
  return map[value] ?? null;
}