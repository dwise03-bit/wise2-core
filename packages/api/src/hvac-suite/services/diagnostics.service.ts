import { Injectable } from '@nestjs/common';
import {
  HvacDiagnosticResult,
  HvacEquipment,
  HvacMeteringDevice,
  HvacReadingMode,
  HvacReadingSet,
} from '@prisma/client';
import {
  bubbleSaturationF,
  dewSaturationF,
  subcoolingF,
  superheatF,
} from '@wise2/hvac-refrigerant';
import { mapPrismaRefrigerant } from '../refrigerant-map';

export type DiagnosticCheckRow = {
  checkKey: string;
  label: string;
  measuredValue: string | null;
  referenceText: string;
  result: HvacDiagnosticResult;
  explanation: string;
};

type SettingsTolerances = {
  subcoolToleranceF: number;
  superheatToleranceF: number;
};

function imbalancePercent(values: number[]): number | null {
  if (values.length < 2) return null;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  if (avg === 0) return 0;
  const maxDev = Math.max(...values.map((v) => Math.abs(v - avg)));
  return Number(((maxDev / avg) * 100).toFixed(1));
}

function classifyBand(
  measured: number | null,
  target: number | null,
  tolerance: number,
): HvacDiagnosticResult {
  if (measured === null) return 'NOT_CHECKED';
  if (target === null) return 'NEEDS_OEM_TARGET';
  const delta = measured - target;
  if (Math.abs(delta) <= tolerance) return 'OK';
  return delta < 0 ? 'LOW' : 'HIGH';
}

@Injectable()
export class HvacDiagnosticsService {
  buildChecks(
    reading: HvacReadingSet,
    equipment: HvacEquipment | null,
    settings: SettingsTolerances,
  ): DiagnosticCheckRow[] {
    const checks: DiagnosticCheckRow[] = [];
    const refrigerant = mapPrismaRefrigerant(reading.refrigerant ?? equipment?.refrigerant);

    let suctionSat: number | null = reading.suctionDewF ?? null;
    let liquidSat: number | null = reading.liquidBubbleF ?? null;
    let superheat: number | null = reading.superheatF ?? null;
    let subcool: number | null = reading.subcoolingF ?? null;

    if (refrigerant) {
      if (reading.suctionPsig != null && suctionSat === null) {
        suctionSat = dewSaturationF(refrigerant, reading.suctionPsig).value;
      }
      if (reading.liquidPsig != null && liquidSat === null) {
        liquidSat = bubbleSaturationF(refrigerant, reading.liquidPsig).value;
      }
      if (superheat === null && reading.suctionPsig != null && reading.suctionLineTempF != null) {
        superheat = superheatF(refrigerant, reading.suctionPsig, reading.suctionLineTempF).value;
      }
      if (subcool === null && reading.liquidPsig != null && reading.liquidLineTempF != null) {
        subcool = subcoolingF(refrigerant, reading.liquidPsig, reading.liquidLineTempF).value;
      }
    }

    const deltaT =
      reading.deltaTF ??
      (reading.returnDbF != null && reading.supplyDbF != null
        ? Number((reading.returnDbF - reading.supplyDbF).toFixed(1))
        : null);

    const metering: HvacMeteringDevice = equipment?.meteringDevice ?? 'unknown';
    const mode = reading.mode;

    if (mode === 'COOLING' || mode === 'HEATING') {
      const oemSh = equipment?.oemTargetSuperheatF ?? null;
      const shResult: HvacDiagnosticResult =
        superheat !== null && superheat < 0
          ? 'RECHECK'
          : metering === 'piston' || metering === 'txv' || metering === 'eev'
            ? classifyBand(superheat, oemSh, settings.superheatToleranceF)
            : superheat === null
              ? 'NOT_CHECKED'
              : oemSh === null
                ? 'NEEDS_OEM_TARGET'
                : classifyBand(superheat, oemSh, settings.superheatToleranceF);

      checks.push({
        checkKey: 'superheat',
        label: 'Superheat',
        measuredValue: superheat != null ? `${superheat} °F` : null,
        referenceText:
          oemSh != null
            ? `OEM target ${oemSh} °F (±${settings.superheatToleranceF} °F)`
            : 'OEM superheat target required for TXV/piston charging validation',
        result: shResult,
        explanation:
          superheat !== null && superheat < 0
            ? "Negative superheat isn't physically meaningful here. Recheck the refrigerant type, gauge and temperature probe before using this reading."
            : shResult === 'OK'
              ? 'Superheat is within tolerance of the OEM charging target.'
              : shResult === 'NEEDS_OEM_TARGET'
                ? 'Enter OEM superheat target on equipment before charging validation.'
                : shResult === 'NOT_CHECKED'
                  ? 'Record suction pressure and suction line temperature to compute superheat.'
                  : shResult === 'RECHECK'
                    ? "Negative superheat isn't physically meaningful here. Recheck the refrigerant type, gauge and temperature probe before using this reading."
                    : `Superheat is ${shResult.toLowerCase()} relative to OEM target.`,
      });

      const oemSub = equipment?.oemTargetSubcoolF ?? null;
      const subResult: HvacDiagnosticResult =
        subcool !== null && subcool < 0
          ? 'RECHECK'
          : classifyBand(subcool, oemSub, settings.subcoolToleranceF);
      checks.push({
        checkKey: 'subcooling',
        label: 'Subcooling',
        measuredValue: subcool != null ? `${subcool} °F` : null,
        referenceText:
          oemSub != null
            ? `OEM target ${oemSub} °F (±${settings.subcoolToleranceF} °F)`
            : 'OEM subcooling target required for subcooling validation',
        result: subResult,
        explanation:
          subcool !== null && subcool < 0
            ? "Negative subcooling isn't physically meaningful here. Recheck the refrigerant type, gauge and liquid-line temperature probe before using this reading."
            : subResult === 'OK'
              ? 'Subcooling is within tolerance of the OEM target.'
              : subResult === 'NEEDS_OEM_TARGET'
                ? 'Enter OEM subcooling target on equipment.'
                : subResult === 'NOT_CHECKED'
                  ? 'Record liquid pressure and liquid line temperature to compute subcooling.'
                  : subResult === 'RECHECK'
                    ? "Negative subcooling isn't physically meaningful here. Recheck the refrigerant type, gauge and liquid-line temperature probe before using this reading."
                    : `Subcooling is ${subResult.toLowerCase()} relative to OEM target.`,
      });
    }

    if (mode === 'COOLING') {
      let dtResult: HvacDiagnosticResult = 'NOT_CHECKED';
      if (deltaT != null) {
        if (deltaT >= 12 && deltaT <= 22) dtResult = 'OK';
        else if (deltaT < 12) dtResult = 'LOW';
        else dtResult = 'HIGH';
      }
      checks.push({
        checkKey: 'delta_t',
        label: 'Temperature split (ΔT)',
        measuredValue: deltaT != null ? `${deltaT} °F` : null,
        referenceText: 'Typical cooling ΔT 12–22 °F return minus supply',
        result: dtResult,
        explanation:
          dtResult === 'OK'
            ? 'Return-to-supply temperature split is in a typical cooling range.'
            : dtResult === 'LOW'
              ? 'Low ΔT may indicate airflow or metering issues — verify airflow and charge.'
              : dtResult === 'HIGH'
                ? 'High ΔT may indicate restricted airflow or low load — verify filter and airflow.'
                : 'Record return and supply dry-bulb temperatures.',
      });
    }

    const tesp =
      reading.tespInWc ??
      (reading.returnStaticInWc != null && reading.supplyStaticInWc != null
        ? Number((reading.returnStaticInWc + reading.supplyStaticInWc).toFixed(2))
        : null);

    if (tesp != null) {
      let tespResult: HvacDiagnosticResult = 'OK';
      if (tesp > 0.9) tespResult = 'HIGH';
      else if (tesp < 0.1) tespResult = 'LOW';
      checks.push({
        checkKey: 'tesp',
        label: 'Total external static pressure',
        measuredValue: `${tesp} in. wc`,
        referenceText: 'Many residential systems target ≤ 0.9 in. wc TESP',
        result: tespResult,
        explanation:
          tespResult === 'OK'
            ? 'TESP is within a typical residential static budget.'
            : 'Static pressure is outside typical range — inspect filter, coil, and duct restrictions.',
      });
    }

    const volts = [reading.voltageL1, reading.voltageL2].filter(
      (v): v is number => v != null && Number.isFinite(v),
    );
    const vImb = imbalancePercent(volts);
    if (vImb != null) {
      const result: HvacDiagnosticResult = vImb > 10 ? 'HIGH' : 'OK';
      checks.push({
        checkKey: 'voltage_imbalance',
        label: 'Voltage imbalance',
        measuredValue: `${vImb}%`,
        referenceText: 'NEMA guideline: keep phase voltage imbalance below 10%',
        result,
        explanation:
          result === 'OK'
            ? 'Voltage imbalance is within the common 10% guideline.'
            : 'Voltage imbalance exceeds 10% — verify supply and connections.',
      });
    }

    const amps = [reading.currentL1, reading.currentL2].filter(
      (v): v is number => v != null && Number.isFinite(v),
    );
    const aImb = imbalancePercent(amps);
    if (aImb != null) {
      const result: HvacDiagnosticResult = aImb > 10 ? 'HIGH' : 'OK';
      checks.push({
        checkKey: 'current_imbalance',
        label: 'Current imbalance',
        measuredValue: `${aImb}%`,
        referenceText: 'NEMA guideline: keep phase current imbalance below 10%',
        result,
        explanation:
          result === 'OK'
            ? 'Current imbalance is within the common 10% guideline.'
            : 'Current imbalance exceeds 10% — verify compressor and electrical supply.',
      });
    }

    void suctionSat;
    void liquidSat;

    return checks;
  }
}