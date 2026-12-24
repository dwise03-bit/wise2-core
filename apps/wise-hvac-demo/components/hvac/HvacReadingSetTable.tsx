import { checkResultPlain, formatRefrigerantLabel, readingKindLabel } from '@/lib/reading-labels';
import { formatDateTimeInTimeZone } from '@/lib/office-format';

type DiagnosticCheck = {
  label: string;
  result: string;
  explanation?: string;
  measuredValue?: string | null;
  referenceText?: string;
};

type ReadingSet = {
  id?: string;
  kind?: string;
  mode?: string;
  source?: string;
  capturedAt?: string;
  refrigerant?: string | null;
  suctionPsig?: number | null;
  liquidPsig?: number | null;
  suctionLineTempF?: number | null;
  liquidLineTempF?: number | null;
  dischargeTempF?: number | null;
  outdoorDbF?: number | null;
  indoorWbF?: number | null;
  returnDbF?: number | null;
  supplyDbF?: number | null;
  returnWbF?: number | null;
  supplyWbF?: number | null;
  returnStaticInWc?: number | null;
  supplyStaticInWc?: number | null;
  voltageL1?: number | null;
  voltageL2?: number | null;
  currentL1?: number | null;
  currentL2?: number | null;
  capacitanceMfd?: number | null;
  suctionDewF?: number | null;
  liquidBubbleF?: number | null;
  superheatF?: number | null;
  subcoolingF?: number | null;
  deltaTF?: number | null;
  tespInWc?: number | null;
  calcVersion?: string | null;
  checks?: DiagnosticCheck[];
};

const MEASURED_ROWS: { key: keyof ReadingSet; label: string; unit: string; calculated?: boolean }[] = [
  { key: 'suctionPsig', label: 'Suction pressure', unit: 'psig' },
  { key: 'liquidPsig', label: 'Liquid pressure', unit: 'psig' },
  { key: 'suctionLineTempF', label: 'Suction line temp', unit: '°F' },
  { key: 'liquidLineTempF', label: 'Liquid line temp', unit: '°F' },
  { key: 'dischargeTempF', label: 'Discharge temp', unit: '°F' },
  { key: 'outdoorDbF', label: 'Outdoor dry-bulb', unit: '°F' },
  { key: 'indoorWbF', label: 'Indoor wet-bulb', unit: '°F' },
  { key: 'returnDbF', label: 'Return dry-bulb', unit: '°F' },
  { key: 'supplyDbF', label: 'Supply dry-bulb', unit: '°F' },
  { key: 'returnWbF', label: 'Return wet-bulb', unit: '°F' },
  { key: 'supplyWbF', label: 'Supply wet-bulb', unit: '°F' },
  { key: 'returnStaticInWc', label: 'Return static', unit: 'in w.c.' },
  { key: 'supplyStaticInWc', label: 'Supply static', unit: 'in w.c.' },
  { key: 'voltageL1', label: 'Voltage L1', unit: 'V' },
  { key: 'voltageL2', label: 'Voltage L2', unit: 'V' },
  { key: 'currentL1', label: 'Current L1', unit: 'A' },
  { key: 'currentL2', label: 'Current L2', unit: 'A' },
  { key: 'capacitanceMfd', label: 'Capacitance', unit: 'µF' },
  { key: 'suctionDewF', label: 'Suction saturation (dew)', unit: '°F', calculated: true },
  { key: 'liquidBubbleF', label: 'Liquid saturation (bubble)', unit: '°F', calculated: true },
  { key: 'superheatF', label: 'Superheat', unit: '°F', calculated: true },
  { key: 'subcoolingF', label: 'Subcooling', unit: '°F', calculated: true },
  { key: 'deltaTF', label: 'Delta T', unit: '°F', calculated: true },
  { key: 'tespInWc', label: 'TESP', unit: 'in w.c.', calculated: true },
];

function formatVal(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') return String(value);
  return String(value);
}

function sourceBadge(source: string | undefined) {
  if (!source) return null;
  const sim = source === 'SIMULATED';
  const label = sim ? 'Simulated' : source === 'MANUAL' ? 'Manual entry' : source;
  return (
    <span
      className={`ml-2 text-[10px] uppercase tracking-wide ${
        sim ? 'text-amber-300' : 'text-slate-500'
      }`}
    >
      {label}
    </span>
  );
}

export function HvacReadingSetTable({
  sets,
  companyTimeZone = 'America/New_York',
}: {
  sets: unknown[];
  companyTimeZone?: string;
}) {
  if (sets.length === 0) {
    return <p className="text-sm text-slate-400">No reading sets captured yet.</p>;
  }

  return (
    <div className="space-y-8">
      {(sets as ReadingSet[]).map((set, index) => {
        const rows = MEASURED_ROWS.filter((row) => {
          const v = set[row.key];
          return v !== null && v !== undefined;
        });

        return (
          <section key={set.id ?? index} className="rounded-xl border border-white/10">
            <header className="border-b border-white/10 bg-white/5 px-4 py-3">
              <p className="text-sm font-medium text-white">
                {readingKindLabel(set.kind)} · {set.mode ?? '—'}
                {sourceBadge(set.source)}
              </p>
              <p className="text-xs text-slate-500">
                {set.capturedAt
                  ? formatDateTimeInTimeZone(set.capturedAt, companyTimeZone)
                  : '—'}
                {set.refrigerant ? ` · Refrigerant ${formatRefrigerantLabel(set.refrigerant)}` : ''}
              </p>
            </header>

            {rows.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Measurement</th>
                    <th className="px-4 py-2 font-medium">Value</th>
                    <th className="px-4 py-2 font-medium">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.key} className="border-t border-white/5">
                      <td className="px-4 py-2 text-slate-300">
                        {row.label}
                        {row.calculated ? (
                          <span className="ml-1 text-[10px] text-cyan-300/80">calc</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2 font-mono text-white">{formatVal(set[row.key])}</td>
                      <td className="px-4 py-2 text-slate-500">{row.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-4 py-3 text-sm text-slate-400">No scalar fields recorded.</p>
            )}

            {set.checks && set.checks.length > 0 ? (
              <div className="border-t border-white/10 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Checks</p>
                <ul className="mt-2 space-y-2">
                  {set.checks.map((check, i) => (
                    <li key={i} className="rounded-lg bg-black/25 p-3 text-sm">
                      <div className="flex flex-wrap justify-between gap-2 font-medium text-slate-200">
                        <span>{check.label}</span>
                        <span className="text-cyan-200">{checkResultPlain(check.result)}</span>
                      </div>
                      {check.measuredValue || check.referenceText ? (
                        <p className="mt-1 text-xs text-slate-500">
                          {[check.measuredValue, check.referenceText].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}
                      {check.explanation ? (
                        <p className="mt-1 text-xs text-slate-400">{check.explanation}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}