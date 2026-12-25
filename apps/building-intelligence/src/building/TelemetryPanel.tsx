import {useEffect,useState} from 'react';
import {getSnapshot,type Snapshot} from './telemetry';
export default function TelemetryPanel(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[status,setStatus]=useState('Not connected'),[auto,setAuto]=useState(false),[request,setRequest]=useState(0),[now,setNow]=useState(Date.now());
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);
 useEffect(()=>{if(!request&&!auto)return;const controller=new AbortController();let active=true;let pending=false;async function refresh(){if(pending)return;pending=true;try{setStatus('Reading gateway…');const s=await getSnapshot(controller.signal);if(active){setSnapshot(s);setStatus('Gateway responded');}}catch(e){if(active)setStatus('Disconnected: '+String(e));}finally{pending=false;}}
 void refresh();const t=auto?setInterval(()=>void refresh(),10000):undefined;return()=>{active=false;controller.abort();clearInterval(t);};},[request,auto]);
 return <div className="wx-gateway"><h2>Read-only gateway</h2><p>Reads configured point snapshots only. No discovery scans or equipment commands.</p><div className="wx-bar"><button onClick={()=>setRequest(n=>n+1)}>Read gateway</button><label className="wx-autorefresh"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>Refresh every 10 seconds</label></div><p role="status">{status}</p>
 {snapshot&&<><p className="wx-source">{snapshot.source==='gateway-fixture'?'TEST FIXTURE — NOT LIVE':snapshot.source==='device-export'?'DEVICE EXPORT — NOT LIVE':'BACNET READPROPERTY — GATEWAY REPORTED'}</p><div className="wx-scroll"><table><thead><tr><th>Point</th><th>Value</th><th>Age / quality</th></tr></thead><tbody>{snapshot.points.map(p=>{const age=Math.floor((now-Date.parse(p.timestamp))/1000);const quality=age<0?'Clock mismatch':age>60?'Stale':'Recent';return <tr key={p.id}><td>{p.name}</td><td>{p.value} {p.unit}</td><td>{quality} · {Math.max(0,age)}s</td></tr>;})}</tbody></table></div></>}
 </div>;
}
