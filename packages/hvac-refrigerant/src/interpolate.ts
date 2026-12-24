export type PtRow = readonly [psig: number, tempF: number];

export type SaturationLookupResult = {
  value: number | null;
  reason?: string;
};

function round1(n: number): number {
  return Number(n.toFixed(1));
}

export function interpolateSaturationF(table: readonly PtRow[], psig: number): SaturationLookupResult {
  if (!Number.isFinite(psig)) {
    return { value: null, reason: 'pressure_not_finite' };
  }
  if (table.length < 2) {
    return { value: null, reason: 'table_too_short' };
  }
  const first = table[0]!;
  const last = table[table.length - 1]!;
  if (psig < first[0] || psig > last[0]) {
    return { value: null, reason: 'pressure_out_of_range' };
  }
  if (psig === first[0]) return { value: round1(first[1]) };
  if (psig === last[0]) return { value: round1(last[1]) };

  for (let i = 1; i < table.length; i += 1) {
    const prev = table[i - 1]!;
    const next = table[i]!;
    if (psig <= next[0]) {
      const ratio = (psig - prev[0]) / (next[0] - prev[0]);
      return { value: round1(prev[1] + ratio * (next[1] - prev[1])) };
    }
  }
  return { value: null, reason: 'interpolation_failed' };
}