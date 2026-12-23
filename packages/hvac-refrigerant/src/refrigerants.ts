export const REFRIGERANTS = [
  'R-410A',
  'R-32',
  'R-454B',
  'R-407C',
  'R-22',
  'R-134a',
] as const;

export type Refrigerant = (typeof REFRIGERANTS)[number];

export function normalizeRefrigerant(value?: string | null): Refrigerant | null {
  if (!value) return null;
  const compact = value.toUpperCase().replace(/[\s_\-]/g, '');
  if (compact === 'R410A' || compact === '410A') return 'R-410A';
  if (compact === 'R22' || compact === '22') return 'R-22';
  if (compact === 'R32' || compact === '32') return 'R-32';
  if (compact === 'R454B' || compact === '454B') return 'R-454B';
  if (compact === 'R407C' || compact === '407C') return 'R-407C';
  if (compact === 'R134A' || compact === '134A') return 'R-134a';
  return null;
}