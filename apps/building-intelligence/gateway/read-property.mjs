import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {isIP} from 'node:net';
const run=promisify(execFile);
const validNumber=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
export function validateConfig(c){
 if(!c||!Array.isArray(c.points)||c.points.length===0||c.points.length>20)throw Error('Configure 1–20 authorized points');
 const ids=new Set();
 for(const p of c.points){
 const [ip,port='47808']=String(p.address).split(':');
 if(isIP(ip)!==4||Number(ip.split('.')[0])>=224||Number(ip.split('.')[0])===0||ip.endsWith('.255')||!validNumber(Number(port),65535)||Number(port)<1||!validNumber(p.device,4194302)||!validNumber(p.instance,4194302)||!['analog-input','analog-value'].includes(p.objectType)||typeof p.id!=='string'||!p.id||ids.has(p.id)||typeof p.name!=='string'||typeof p.unit!=='string')throw Error('Invalid configured BACnet point');
 ids.add(p.id);
 }
 return c.points;
}
export async function readConfigured(config,exec=run,binary='/usr/local/bin/bacrp'){
 const points=validateConfig(config);const results=[];
 for(const p of points){
 // Fixed ReadProperty present-value. Destination is explicitly configured; no wildcard, discovery request or write path exposed to the UI.
 const {stdout}=await exec(binary,[String(p.device),p.objectType,String(p.instance),'present-value','--mac',p.address],{timeout:5000,maxBuffer:4096});
 const raw=stdout.trim();if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)||!Number.isFinite(Number(raw)))throw Error('Unrecognized bacrp response for '+p.id);
 results.push({id:p.id,name:p.name,unit:p.unit,value:Number(raw),timestamp:new Date().toISOString()});
 }
 return {source:'bacnet-readproperty',points:results};
}
