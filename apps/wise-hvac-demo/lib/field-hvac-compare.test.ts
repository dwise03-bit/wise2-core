import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildHvacFieldCompare } from './field-hvac-compare.ts';
import { emptyMeasurement, type Measurement } from './measurements.ts';

const stamp = '2026-12-24T12:00:00.000Z';

function m(key: string, value: number | null): Measurement {
  return { ...emptyMeasurement(key, stamp), value, source: 'manual', status: 'valid' };
}

function snap(entries: Record<string, number | null>) {
  return Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, m(k, v)]));
}

describe('buildHvacFieldCompare', () => {
  it('pressure rows never assign a verdict', () => {
    const testIn = snap({ suction_pressure: 95, liquid_pressure: 310 });
    const testOut = snap({ suction_pressure: 118, liquid_pressure: 350 });
    const rows = buildHvacFieldCompare(testIn, testOut, 'R_410A', {
      oemSuperheatF: 10,
      oemSubcoolF: 10,
    });
    const suction = rows.find((r) => r.key === 'suction_pressure');
    const liquid = rows.find((r) => r.key === 'liquid_pressure');
    assert.equal(suction?.status, '—');
    assert.equal(liquid?.status, '—');
  });

  it('superheat and subcooling need OEM targets for Low/High/OK', () => {
    const testIn = snap({
      suction_pressure: 95,
      suction_line_temp: 45,
      liquid_pressure: 310,
      liquid_line_temp: 98,
    });
    const testOut = snap({
      suction_pressure: 118,
      suction_line_temp: 50,
      liquid_pressure: 350,
      liquid_line_temp: 96,
      return_db: 78,
      supply_db: 61,
    });
    const withoutOem = buildHvacFieldCompare(testIn, testOut, 'R_410A');
    assert.equal(withoutOem.find((r) => r.key === 'superheat')?.status, '—');
    assert.equal(withoutOem.find((r) => r.key === 'subcooling')?.status, '—');

    const withOem = buildHvacFieldCompare(testIn, testOut, 'R_410A', {
      oemSuperheatF: 10,
      oemSubcoolF: 10,
    });
    assert.equal(withOem.find((r) => r.key === 'superheat')?.status, 'OK');
    assert.equal(withOem.find((r) => r.key === 'subcooling')?.status, 'OK');
    assert.equal(withOem.find((r) => r.key === 'delta_t')?.status, 'OK');
  });

  it('negative superheat or subcooling yields Recheck', () => {
    const testIn = snap({
      suction_pressure: 118,
      suction_line_temp: 38,
      liquid_pressure: 350,
      liquid_line_temp: 108,
    });
    const testOut = snap({
      suction_pressure: 118,
      suction_line_temp: 38,
      liquid_pressure: 350,
      liquid_line_temp: 108,
    });
    const rows = buildHvacFieldCompare(testIn, testOut, 'R_410A', {
      oemSuperheatF: 10,
      oemSubcoolF: 10,
    });
    assert.equal(rows.find((r) => r.key === 'superheat')?.status, 'Recheck');
    assert.equal(rows.find((r) => r.key === 'subcooling')?.status, 'Recheck');
  });

  it('amperage has no verdict without rated amperage', () => {
    const testIn = snap({ amperage: 8 });
    const testOut = snap({ amperage: 12 });
    const rows = buildHvacFieldCompare(testIn, testOut, 'R_410A');
    assert.equal(rows.find((r) => r.key === 'amperage')?.status, '—');

    const rated = buildHvacFieldCompare(testIn, testOut, 'R_410A', { ratedAmperageA: 10 });
    const ampStatus = rated.find((r) => r.key === 'amperage')?.status;
    assert.ok(ampStatus === 'High' || ampStatus === 'OK');
  });
});