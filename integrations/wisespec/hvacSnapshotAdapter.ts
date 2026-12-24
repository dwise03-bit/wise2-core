// WISE² HVAC snapshot consumer. Does not infer sensor-to-component mappings.
export type State = 'CONNECTED'|'DEGRADED'|'NO_TELEMETRY'|'DEMO';
export type Measurement = { value: number; unit: string };
export type Snapshot = { state: State; capturedAt: string|null; ageSeconds: number|null; readings: Record<string, Measurement>; reason: string|null };
const units: Record<string, readonly string[]> = {
  suctionPressure:['psig','kPa'], dischargePressure:['psig','kPa'],
  suctionLineTemp:['degF','degC'], liquidLineTemp:['degF','degC'],
  superheat:['deltaF','deltaC'], subcooling:['deltaF','deltaC'], voltage:['V'], current:['A']
};
function unavailable(reason: string, state: State='DEGRADED'): Snapshot {
  return {state,capturedAt:null,ageSeconds:null,readings:{},reason};
}
export function validateSnapshot(raw: unknown, expectedNode: string, now = Date.now(), maxAgeSeconds = 120): Snapshot {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return unavailable('Invalid snapshot');
  const r=raw as Record<string,unknown>;
  if (r.nodeId!==expectedNode) return unavailable('Unexpected device identity');
  if (r.connectionState==='DEMO') return unavailable('Source is explicitly demo','DEMO');
  if (r.connectionState==='NO_TELEMETRY') return unavailable('No measurements','NO_TELEMETRY');
  if (r.connectionState!=='CONNECTED' || r.quality!=='ok') return unavailable('Source is not verified connected');
  if (typeof r.capturedAt!=='string') return unavailable('Missing capture timestamp');
  const t=Date.parse(r.capturedAt);
  if (!Number.isFinite(t)||t>now+5000) return unavailable('Invalid/future capture timestamp');
  const age=Math.max(0,(now-t)/1000);
  if(age>maxAgeSeconds) return unavailable('Stale measurement');
  if(!r.reading || typeof r.reading!=='object'||Array.isArray(r.reading)) return unavailable('Missing readings','NO_TELEMETRY');
  const readings: Record<string,Measurement>={};
  for(const [key,value] of Object.entries(r.reading)) {
    if(!Object.hasOwn(units,key)) continue;
    if(!value||typeof value!=='object'||Array.isArray(value)) return unavailable('Malformed measurement');
    const m=value as Record<string,unknown>;
    if(typeof m.value!=='number'||!Number.isFinite(m.value)||typeof m.unit!=='string'||!units[key].includes(m.unit)) return unavailable('Unexpected unit or invalid value');
    readings[key]={value:m.value,unit:m.unit};
  }
  if(!Object.keys(readings).length) return unavailable('No recognized measurements','NO_TELEMETRY');
  return {state:'CONNECTED',capturedAt:r.capturedAt,ageSeconds:age,readings,reason:null};
}
// Token is supplied by an authenticated caller and never embedded, persisted or logged.
export async function readHvacSnapshot(apiOrigin: string, nodeId: string, bearer: string, signal?: AbortSignal):Promise<Snapshot> {
  try {
    const base=new URL(apiOrigin);
    if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||base.pathname!=='/'||!['api.wise2.net','www.wise2.net','wise2.net','hvac.wise2.net'].includes(base.hostname)) return unavailable('Unapproved API origin');
    if(!nodeId||!bearer) return unavailable('Authentication and device identity required');
    const url=new URL('/api/v1/hvac/telemetry/'+encodeURIComponent(nodeId)+'/latest',base);
    const res=await fetch(url,{headers:{Authorization:'Bearer '+bearer,Accept:'application/json'},cache:'no-store',redirect:'error',signal});
    if(!res.ok) return unavailable('Telemetry endpoint returned HTTP '+res.status);
    return validateSnapshot(await res.json(),nodeId);
  } catch { return unavailable('Telemetry transport unavailable'); }
}
