export interface Reading {timestamp:string;temperatureF:number;humidity:number}
export function parseReadings(csv:string):Reading[]{
 const rows=csv.trim().replace(/^\uFEFF/,'').split(/\r?\n/);
 if(rows.shift()?.trim()!=='timestamp,temperatureF,humidity')throw Error('Expected timestamp,temperatureF,humidity header');
 const items=rows.filter(r=>r.trim()).map((row,i)=>{
  const fields=row.split(',').map(s=>s.trim()); const [timestamp,t,h]=fields;
  const temperatureF=Number(t),humidity=Number(h);
  if(fields.length!==3||!t||!h||!Number.isFinite(Date.parse(timestamp))||!Number.isFinite(temperatureF)||!Number.isFinite(humidity)||humidity<0||humidity>100)throw Error('Invalid reading at row '+(i+2));
  return {timestamp:new Date(timestamp).toISOString(),temperatureF,humidity};
 }); if(!items.length)throw Error('No readings found');return items.sort((a,b)=>a.timestamp.localeCompare(b.timestamp));
}
export function downloadJSON(data:unknown,name:string){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
