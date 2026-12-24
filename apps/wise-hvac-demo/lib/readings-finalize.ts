type ReadingCheck = { result?: string };
type ReadingSet = { kind?: string; checks?: ReadingCheck[] };

const FAILING = new Set(['LOW', 'HIGH', 'FAIL', 'WARN']);

export function afterRepairReadingsNeedOfficeConfirm(sets: unknown[]): boolean {
  const rows = sets as ReadingSet[];
  const after = rows.find((s) => s.kind === 'TEST_OUT');
  if (!after?.checks?.length) return false;
  return after.checks.some((c) => c.result && FAILING.has(c.result));
}