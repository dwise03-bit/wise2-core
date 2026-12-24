import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDatetimeLocalInTimeZone } from './office-datetime.ts';

test('formatDatetimeLocalInTimeZone uses company timezone not UTC', () => {
  const instant = new Date('2026-08-29T16:11:00.000Z');
  const eastern = formatDatetimeLocalInTimeZone(instant, 'America/New_York');
  assert.equal(eastern, '2026-08-29T12:11');
});