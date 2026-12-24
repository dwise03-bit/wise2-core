/**
 * Field P-T lookups for WISE² Field Tech (web).
 * Saturation values follow the equipment data plate and manufacturer guidance;
 * the technician makes the final call on charge and service decisions.
 */

import {
  bubbleSaturationF as bubbleLookup,
  dewSaturationF as dewLookup,
  normalizeRefrigerant as normalizePkg,
  subcoolingF as subcoolingLookup,
  superheatF as superheatLookup,
  type Refrigerant,
} from '@wise2/hvac-refrigerant';

export type KnownRefrigerant = Refrigerant;

export function normalizeRefrigerant(value?: string | null): KnownRefrigerant | null {
  return normalizePkg(value);
}

/** Dew-point saturation (vapor) — use at the suction / low side for superheat. */
export function saturationTempF(
  refrigerant: string | null | undefined,
  psig: number | null,
): number | null {
  const result = dewLookup(refrigerant, psig);
  return result.value;
}

/** Bubble-point saturation (liquid) — use at the liquid line for subcooling. */
export function bubbleSaturationTempF(
  refrigerant: string | null | undefined,
  psig: number | null,
): number | null {
  return bubbleLookup(refrigerant, psig).value;
}

export function superheatF(
  refrigerant: string | null | undefined,
  suctionPsig: number | null,
  suctionLineTempF: number | null,
): number | null {
  return superheatLookup(refrigerant, suctionPsig, suctionLineTempF).value;
}

export function subcoolingF(
  refrigerant: string | null | undefined,
  liquidPsig: number | null,
  liquidLineTempF: number | null,
): number | null {
  return subcoolingLookup(refrigerant, liquidPsig, liquidLineTempF).value;
}

export const REFRIGERANT_CHOICES: KnownRefrigerant[] = [
  'R-410A',
  'R-32',
  'R-454B',
  'R-407C',
  'R-22',
  'R-134a',
];