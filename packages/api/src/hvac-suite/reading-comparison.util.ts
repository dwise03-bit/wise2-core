import { HvacReadingKind } from '@prisma/client';

export type ReadingComparisonInput = {
  kind: HvacReadingKind | string;
  capturedAt: Date | string;
  superheatF?: number | null;
  subcoolingF?: number | null;
  deltaTF?: number | null;
  suctionPsig?: number | null;
  liquidPsig?: number | null;
  returnDbF?: number | null;
  supplyDbF?: number | null;
};

export type ReadingMetricDelta = {
  label: string;
  testIn: number | null;
  testOut: number | null;
  delta: number | null;
  unit: string;
};

export type ReadingComparisonPayload = {
  testInCapturedAt: string | null;
  testOutCapturedAt: string | null;
  metrics: ReadingMetricDelta[];
  summary: string;
};

function pickLatest(
  sets: ReadingComparisonInput[],
  kind: HvacReadingKind,
): ReadingComparisonInput | null {
  const matches = sets.filter((s) => s.kind === kind);
  if (!matches.length) return null;
  return matches.sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime(),
  )[0];
}

function metric(
  label: string,
  unit: string,
  testIn: ReadingComparisonInput | null,
  testOut: ReadingComparisonInput | null,
  key: keyof ReadingComparisonInput,
): ReadingMetricDelta {
  const a = testIn?.[key];
  const b = testOut?.[key];
  const testInVal = typeof a === 'number' ? a : null;
  const testOutVal = typeof b === 'number' ? b : null;
  const delta =
    testInVal != null && testOutVal != null
      ? Number((testOutVal - testInVal).toFixed(2))
      : null;
  return { label, testIn: testInVal, testOut: testOutVal, delta, unit };
}

export function buildReadingComparison(
  sets: ReadingComparisonInput[],
): ReadingComparisonPayload | null {
  const testIn = pickLatest(sets, HvacReadingKind.TEST_IN);
  const testOut = pickLatest(sets, HvacReadingKind.TEST_OUT);
  if (!testIn && !testOut) return null;

  const metrics = [
    metric('Superheat', '°F', testIn, testOut, 'superheatF'),
    metric('Subcooling', '°F', testIn, testOut, 'subcoolingF'),
    metric('Temperature drop (ΔT)', '°F', testIn, testOut, 'deltaTF'),
    metric('Suction pressure', 'psig', testIn, testOut, 'suctionPsig'),
    metric('Liquid pressure', 'psig', testIn, testOut, 'liquidPsig'),
    metric('Return air', '°F', testIn, testOut, 'returnDbF'),
    metric('Supply air', '°F', testIn, testOut, 'supplyDbF'),
  ].filter((m) => m.testIn != null || m.testOut != null);

  const improved = metrics.filter(
    (m) => m.delta != null && Math.abs(m.delta) >= 0.1,
  ).length;

  return {
    testInCapturedAt: testIn ? new Date(testIn.capturedAt).toISOString() : null,
    testOutCapturedAt: testOut ? new Date(testOut.capturedAt).toISOString() : null,
    metrics,
    summary:
      testIn && testOut
        ? improved
          ? `${improved} measured value${improved === 1 ? '' : 's'} changed between test-in and test-out.`
          : 'Test-in and test-out readings are available for this job.'
        : testIn
          ? 'Test-in captured; test-out not recorded yet.'
          : 'Test-out captured; test-in not recorded yet.',
  };
}