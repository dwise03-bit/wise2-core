import { GENERATED_PT_META, GENERATED_PT_TABLES } from './generated/pt-tables';
import { interpolateSaturationF, type SaturationLookupResult } from './interpolate';
import { normalizeRefrigerant, REFRIGERANTS, type Refrigerant } from './refrigerants';

export { REFRIGERANTS, normalizeRefrigerant, type Refrigerant };
export type { SaturationLookupResult };

export const PT_DATA_VERSION: string = GENERATED_PT_META.ptDataVersion;

function lookup(
  kind: Refrigerant | string | null | undefined,
  psig: number | null | undefined,
  phase: 'dew' | 'bubble',
): SaturationLookupResult {
  const refrigerant = typeof kind === 'string' ? normalizeRefrigerant(kind) : kind;
  if (!refrigerant) {
    return { value: null, reason: 'unknown_refrigerant' };
  }
  if (psig === null || psig === undefined) {
    return { value: null, reason: 'pressure_missing' };
  }
  const tables = GENERATED_PT_TABLES[refrigerant];
  if (!tables) {
    return { value: null, reason: 'unknown_refrigerant' };
  }
  return interpolateSaturationF(phase === 'dew' ? tables.dew : tables.bubble, psig);
}

export function dewSaturationF(
  refrigerant: Refrigerant | string | null | undefined,
  psig: number | null | undefined,
): SaturationLookupResult {
  return lookup(refrigerant, psig, 'dew');
}

export function bubbleSaturationF(
  refrigerant: Refrigerant | string | null | undefined,
  psig: number | null | undefined,
): SaturationLookupResult {
  return lookup(refrigerant, psig, 'bubble');
}

function calcDelta(
  sat: SaturationLookupResult,
  lineTempF: number | null | undefined,
  mode: 'superheat' | 'subcooling',
): SaturationLookupResult {
  if (sat.value === null) {
    return { value: null, reason: sat.reason };
  }
  if (lineTempF === null || lineTempF === undefined || !Number.isFinite(lineTempF)) {
    return { value: null, reason: 'line_temp_missing' };
  }
  const delta =
    mode === 'superheat'
      ? lineTempF - sat.value
      : sat.value - lineTempF;
  return { value: Number(delta.toFixed(1)) };
}

export function superheatF(
  refrigerant: Refrigerant | string | null | undefined,
  suctionPsig: number | null | undefined,
  suctionLineF: number | null | undefined,
): SaturationLookupResult {
  return calcDelta(dewSaturationF(refrigerant, suctionPsig), suctionLineF, 'superheat');
}

export function subcoolingF(
  refrigerant: Refrigerant | string | null | undefined,
  liquidPsig: number | null | undefined,
  liquidLineF: number | null | undefined,
): SaturationLookupResult {
  return calcDelta(bubbleSaturationF(refrigerant, liquidPsig), liquidLineF, 'subcooling');
}