import { superheatF, subcoolingF, normalizeRefrigerant } from '@wise2/hvac-refrigerant';
import type { Measurement } from './measurements';

export type FieldCompareRow = {
  key: string;
  label: string;
  testIn: string;
  testOut: string;
  change: string;
  status: string;
};

function num(
  snapshot: Record<string, Measurement> | null | undefined,
  key: string,
): number | null {
  if (!snapshot) return null;
  const v = snapshot[key]?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function fmt(value: number | null, unit: string): string {
  if (value === null) return 'Not measured';
  const digits = unit === '°F' ? 1 : unit === 'in. wc' ? 2 : 1;
  return `${value.toFixed(digits)} ${unit}`.trim();
}

function classifyDeltaT(before: number | null, after: number | null): string {
  if (before === null || after === null) return '—';
  if (after >= before - 0.5 && after <= before + 0.5) return 'OK';
  return after > before ? 'High' : 'Low';
}

function classifyVsTarget(value: number | null, target: number | null, tolerance: number): string {
  if (value === null) return '—';
  if (value < 0) return 'Recheck';
  if (target === null) return '—';
  const delta = value - target;
  if (Math.abs(delta) <= tolerance) return 'OK';
  return delta < 0 ? 'Low' : 'High';
}

/**
 * Before/after repair table aligned with office diagnostics (superheat, subcooling, ΔT).
 */
export function buildHvacFieldCompare(
  testIn: Record<string, Measurement> | null | undefined,
  testOut: Record<string, Measurement> | null | undefined,
  equipmentRefrigerant: string | null | undefined,
  options?: {
    oemSuperheatF?: number | null;
    oemSubcoolF?: number | null;
    superheatToleranceF?: number;
    subcoolToleranceF?: number;
  },
): FieldCompareRow[] {
  const refrigerant = normalizeRefrigerant(equipmentRefrigerant ?? undefined);
  const shTol = options?.superheatToleranceF ?? 3;
  const subTol = options?.subcoolToleranceF ?? 3;
  const oemSh = options?.oemSuperheatF ?? null;
  const oemSub = options?.oemSubcoolF ?? null;

  const computeSh = (snap: Record<string, Measurement> | null | undefined) => {
    if (!refrigerant) return null;
    const sp = num(snap, 'suction_pressure');
    const st = num(snap, 'suction_line_temp');
    if (sp === null || st === null) return null;
    return superheatF(refrigerant, sp, st).value;
  };

  const computeSub = (snap: Record<string, Measurement> | null | undefined) => {
    if (!refrigerant) return null;
    const lp = num(snap, 'liquid_pressure');
    const lt = num(snap, 'liquid_line_temp');
    if (lp === null || lt === null) return null;
    return subcoolingF(refrigerant, lp, lt).value;
  };

  const computeDt = (snap: Record<string, Measurement> | null | undefined) => {
    const ret = num(snap, 'return_db');
    const sup = num(snap, 'supply_db');
    if (ret === null || sup === null) return null;
    return Number((ret - sup).toFixed(1));
  };

  const rows: FieldCompareRow[] = [];

  const pressureKeys: Array<{ key: string; label: string; unit: string }> = [
    { key: 'suction_pressure', label: 'Suction pressure', unit: 'PSIG' },
    { key: 'liquid_pressure', label: 'Liquid pressure', unit: 'PSIG' },
  ];

  for (const { key, label, unit } of pressureKeys) {
    const b = num(testIn, key);
    const a = num(testOut, key);
    rows.push({
      key,
      label,
      testIn: fmt(b, unit),
      testOut: fmt(a, unit),
      change: b !== null && a !== null ? fmt(Number((a - b).toFixed(1)), unit) : '—',
      status: classifyDeltaT(b, a),
    });
  }

  const shIn = computeSh(testIn);
  const shOut = computeSh(testOut);
  rows.push({
    key: 'superheat',
    label: 'Superheat',
    testIn: fmt(shIn, '°F'),
    testOut: fmt(shOut, '°F'),
    change: shIn !== null && shOut !== null ? fmt(Number((shOut - shIn).toFixed(1)), '°F') : '—',
    status:
      shOut !== null && shOut < 0
        ? 'Recheck'
        : classifyVsTarget(shOut, oemSh, shTol),
  });

  const subIn = computeSub(testIn);
  const subOut = computeSub(testOut);
  rows.push({
    key: 'subcooling',
    label: 'Subcooling',
    testIn: fmt(subIn, '°F'),
    testOut: fmt(subOut, '°F'),
    change: subIn !== null && subOut !== null ? fmt(Number((subOut - subIn).toFixed(1)), '°F') : '—',
    status:
      subOut !== null && subOut < 0
        ? 'Recheck'
        : classifyVsTarget(subOut, oemSub, subTol),
  });

  const dtIn = computeDt(testIn);
  const dtOut = computeDt(testOut);
  rows.push({
    key: 'delta_t',
    label: 'Temperature split (ΔT)',
    testIn: fmt(dtIn, '°F'),
    testOut: fmt(dtOut, '°F'),
    change: dtIn !== null && dtOut !== null ? fmt(Number((dtOut - dtIn).toFixed(1)), '°F') : '—',
    status:
      dtOut !== null
        ? dtOut >= 12 && dtOut <= 22
          ? 'OK'
          : dtOut < 12
            ? 'Low'
            : 'High'
        : '—',
  });

  const tespIn = num(testIn, 'tesp');
  const tespOut = num(testOut, 'tesp');
  rows.push({
    key: 'tesp',
    label: 'Total external static',
    testIn: fmt(tespIn, 'in. wc'),
    testOut: fmt(tespOut, 'in. wc'),
    change:
      tespIn !== null && tespOut !== null
        ? fmt(Number((tespOut - tespIn).toFixed(2)), 'in. wc')
        : '—',
    status:
      tespOut !== null ? (tespOut > 0.9 ? 'High' : tespOut < 0.1 ? 'Low' : 'OK') : '—',
  });

  const ampIn = num(testIn, 'amperage');
  const ampOut = num(testOut, 'amperage');
  rows.push({
    key: 'amperage',
    label: 'Amperage',
    testIn: fmt(ampIn, 'AAC'),
    testOut: fmt(ampOut, 'AAC'),
    change: ampIn !== null && ampOut !== null ? fmt(Number((ampOut - ampIn).toFixed(2)), 'AAC') : '—',
    status: classifyDeltaT(ampIn, ampOut),
  });

  // Fallback display for any catalog keys still stored only as measurements
  for (const snap of [testIn, testOut]) {
    if (!snap) continue;
    for (const [key, m] of Object.entries(snap)) {
      if (rows.some((r) => r.key === key)) continue;
      if (m.value === null) continue;
    }
  }

  return rows;
}