import type { Measurement } from './measurements';
import { getWise2AccessToken } from './session';
import { wise2Fetch } from './wise2-api';

function num(snapshot: Record<string, Measurement>, key: string): number | undefined {
  const v = snapshot[key]?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function mapSource(snapshot: Record<string, Measurement>): 'MANUAL' | 'SIMULATED' {
  const anySim = Object.values(snapshot).some((m) => m.simulated === true);
  if (anySim) return 'SIMULATED';
  return 'MANUAL';
}

export type SuiteReadingKind = 'TEST_IN' | 'TEST_OUT' | 'OTHER';

export async function postSuiteReadingSet(
  jobId: string,
  kind: SuiteReadingKind,
  snapshot: Record<string, Measurement>,
  mode: 'COOLING' | 'HEATING' = 'COOLING',
): Promise<{ ok: boolean; status: number; error?: string; body?: unknown }> {
  const accessToken = await getWise2AccessToken();
  if (!accessToken) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  const source = mapSource(snapshot);
  const payload = {
    jobId,
    kind,
    mode,
    source,
    capturedAt: new Date().toISOString(),
    suctionPsig: num(snapshot, 'suction_pressure'),
    liquidPsig: num(snapshot, 'liquid_pressure'),
    suctionLineTempF: num(snapshot, 'suction_line_temp'),
    liquidLineTempF: num(snapshot, 'liquid_line_temp'),
    returnDbF: num(snapshot, 'return_db'),
    supplyDbF: num(snapshot, 'supply_db'),
    returnWbF: num(snapshot, 'return_wb'),
    supplyWbF: num(snapshot, 'supply_wb'),
    returnStaticInWc: num(snapshot, 'return_static'),
    supplyStaticInWc: num(snapshot, 'supply_static'),
    voltageL1: num(snapshot, 'line_voltage'),
    currentL1: num(snapshot, 'amperage'),
    capacitanceMfd: num(snapshot, 'capacitance'),
  };

  const response = await wise2Fetch('hvac-suite/readings', accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (body && typeof body === 'object' && 'message' in body && String((body as { message: unknown }).message)) ||
      `Could not save readings (${response.status})`;
    return { ok: false, status: response.status, error: message, body };
  }
  return { ok: true, status: response.status, body };
}