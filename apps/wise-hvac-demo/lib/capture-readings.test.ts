import assert from 'node:assert/strict';
import test from 'node:test';
import { captureSnapshot } from './field-session.ts';
import { emptyMeasurement, deriveMeasurements } from './measurements.ts';
import { buildSimulatedKitSnapshot } from './simulated-kit-readings.ts';

test('captureSnapshot preserves technician manual entries exactly', () => {
  const stamp = '2026-12-24T12:00:00.000Z';
  const measurements = {
    suction_pressure: { ...emptyMeasurement('suction_pressure', stamp), value: 95.5, source: 'manual' as const, status: 'valid' as const },
    liquid_pressure: { ...emptyMeasurement('liquid_pressure', stamp), value: 310.2, source: 'manual' as const, status: 'valid' as const },
    suction_line_temp: { ...emptyMeasurement('suction_line_temp', stamp), value: 44.1, source: 'manual' as const, status: 'valid' as const },
  };
  const snap = captureSnapshot(measurements);
  assert.equal(snap.suction_pressure?.value, 95.5);
  assert.equal(snap.liquid_pressure?.value, 310.2);
  assert.equal(snap.suction_line_temp?.value, 44.1);
  assert.equal(snap.suction_pressure?.source, 'manual');
});

test('captureSnapshot does not inject simulated values when demo kit was not used', () => {
  const stamp = '2026-12-24T12:00:00.000Z';
  const measurements = {
    suction_pressure: { ...emptyMeasurement('suction_pressure', stamp), value: 80, source: 'manual' as const, status: 'valid' as const },
  };
  const snap = captureSnapshot(measurements);
  assert.equal(snap.suction_pressure?.simulated, undefined);
});

test('buildSimulatedKitSnapshot returns null without equipment refrigerant', () => {
  assert.equal(buildSimulatedKitSnapshot(null, 'fault'), null);
  assert.equal(buildSimulatedKitSnapshot(undefined, 'repaired'), null);
});

test('deriveMeasurements leaves superheat uncalculated without refrigerant', () => {
  const stamp = '2026-12-24T12:00:00.000Z';
  const raw = {
    suction_pressure: { ...emptyMeasurement('suction_pressure', stamp), value: 118, source: 'manual' as const, status: 'valid' as const },
    suction_line_temp: { ...emptyMeasurement('suction_line_temp', stamp), value: 52, source: 'manual' as const, status: 'valid' as const },
  };
  const derived = deriveMeasurements(raw, null);
  assert.equal(derived.superheat?.value, null);
  assert.equal(derived.subcooling?.value, null);
});