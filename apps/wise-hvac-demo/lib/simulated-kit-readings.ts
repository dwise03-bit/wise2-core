import {
  bubbleSaturationF,
  dewSaturationF,
  normalizeRefrigerant,
  type Refrigerant,
} from '@wise2/hvac-refrigerant';

export type SimulatedKitPhase = 'fault' | 'repaired';

export type SimulatedKitSnapshot = {
  pressureLow: number;
  pressureHigh: number;
  tempEvap: number;
  tempCond: number;
  voltage: number;
  current: number;
  superheat: number;
  subcooling: number;
  returnDbF: number;
  supplyDbF: number;
  refrigerant: string;
  simulated: true;
  simulatedPhase: SimulatedKitPhase;
  updatedAt: string;
};

function prismaToRefrigerant(raw: string | null | undefined): Refrigerant | null {
  return normalizeRefrigerant(raw ?? undefined);
}

function lineTempFromSuperheat(refrigerant: Refrigerant, suctionPsig: number, superheatF: number) {
  const dew = dewSaturationF(refrigerant, suctionPsig).value;
  if (dew == null) return 50;
  return Number((dew + superheatF).toFixed(1));
}

function lineTempFromSubcool(refrigerant: Refrigerant, liquidPsig: number, subcoolF: number) {
  const bubble = bubbleSaturationF(refrigerant, liquidPsig).value;
  if (bubble == null) return 95;
  return Number((bubble - subcoolF).toFixed(1));
}

/**
 * HVAC demo kit: coherent pressures and line temps for the job refrigerant.
 * `fault` = undercharged / low airflow symptom set; `repaired` = typical cooling charge.
 */
export function buildSimulatedKitSnapshot(
  equipmentRefrigerant: string | null | undefined,
  phase: SimulatedKitPhase,
  now = new Date(),
): SimulatedKitSnapshot | null {
  const refrigerant = prismaToRefrigerant(equipmentRefrigerant);
  if (!refrigerant) return null;
  const label = equipmentRefrigerant ?? 'R_410A';

  if (phase === 'fault') {
    const suctionPsig = 102;
    const liquidPsig = 338;
    const superheatF = 22;
    const subcoolF = 1.5;
    return {
      pressureLow: suctionPsig,
      pressureHigh: liquidPsig,
      tempEvap: lineTempFromSuperheat(refrigerant, suctionPsig, superheatF),
      tempCond: lineTempFromSubcool(refrigerant, liquidPsig, subcoolF),
      voltage: 240.2,
      current: 8.1,
      superheat: superheatF,
      subcooling: subcoolF,
      returnDbF: 78,
      supplyDbF: 72,
      refrigerant: label,
      simulated: true,
      simulatedPhase: 'fault',
      updatedAt: now.toISOString(),
    };
  }

  const suctionPsig = 118;
  const liquidPsig = 392;
  const superheatF = 11;
  const subcoolF = 10;
  return {
    pressureLow: suctionPsig,
    pressureHigh: liquidPsig,
    tempEvap: lineTempFromSuperheat(refrigerant, suctionPsig, superheatF),
    tempCond: lineTempFromSubcool(refrigerant, liquidPsig, subcoolF),
    voltage: 240.1,
    current: 11.4,
    superheat: superheatF,
    subcooling: subcoolF,
    returnDbF: 78,
    supplyDbF: 61,
    refrigerant: label,
    simulated: true,
    simulatedPhase: 'repaired',
    updatedAt: now.toISOString(),
  };
}