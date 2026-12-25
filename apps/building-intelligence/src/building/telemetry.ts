export type PointReading={id:string;name:string;unit:string;value:number;timestamp:string};
export type Snapshot={source:'bacnet-readproperty'|'gateway-fixture'|'device-export';points:PointReading[]};
export function parseSnapshot(value:unknown):Snapshot{
 if(!value||typeof value!=='object')throw Error('Invalid telemetry response');
 const v=value as Record<string,unknown>;
 if(v.source!=='bacnet-readproperty'&&v.source!=='gateway-fixture'&&v.source!=='device-export')throw Error('Unknown telemetry provenance');
 if(!Array.isArray(v.points)||v.points.length>1000)throw Error('Invalid point collection');
 const ids=new Set<string>();
 const points=v.points.map((entry:unknown)=>{
 if(!entry||typeof entry!=='object')throw Error('Invalid point');
 const p=entry as Record<string,unknown>;
 if(typeof p.id!=='string'||p.id.length>128||ids.has(p.id)||typeof p.name!=='string'||p.name.length>200||typeof p.unit!=='string'||p.unit.length>32||typeof p.value!=='number'||!Number.isFinite(p.value)||typeof p.timestamp!=='string'||!Number.isFinite(Date.parse(p.timestamp)))throw Error('Malformed point record');
 ids.add(p.id);return {id:p.id,name:p.name,unit:p.unit,value:p.value,timestamp:new Date(p.timestamp).toISOString()};
 });
 return {source:v.source,points};
}
export async function getSnapshot(signal:AbortSignal):Promise<Snapshot>{
 const response=await fetch('/api/building/telemetry',{method:'GET',credentials:'same-origin',cache:'no-store',signal,headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('Telemetry gateway unavailable (HTTP '+response.status+')');
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('No telemetry gateway configured');
 const body=await response.text();if(body.length>300000)throw Error('Telemetry response too large');
 return parseSnapshot(JSON.parse(body));
}
