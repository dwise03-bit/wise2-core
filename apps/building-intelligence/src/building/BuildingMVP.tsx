import { useEffect,useRef,useState } from 'react';
import { createBuilding, layers, type BuildingScene, type Layer, type Mode } from './scene';
import { downloadJSON,parseReadings,type Reading } from './data';
import './building.css';
const defaults=['Verify equipment labels','Inspect electrical panel','Check duct insulation','Record sensor readings','Document deficiencies'];
type Tab='model'|'blueprint'|'sensors'|'inspection';
function PdfView({file}:{file:File|null}){
 const canvas=useRef<HTMLCanvasElement>(null);const [error,setError]=useState('');const [page,setPage]=useState(1);const [count,setCount]=useState(0);
 useEffect(()=>{setPage(1);},[file]);
 useEffect(()=>{if(!file)return;let stop=false;let destroy:(()=>void)|undefined;let cancel:(()=>void)|undefined;
 (async()=>{try{setError('');const pdf=await import('pdfjs-dist');const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');pdf.GlobalWorkerOptions.workerSrc=worker.default;
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())});destroy=()=>{void task.destroy();};const doc=await task.promise;if(stop)return;setCount(doc.numPages);const p=await doc.getPage(Math.min(page,doc.numPages));if(stop||!canvas.current)return;
 const viewport=p.getViewport({scale:1.4});const c=canvas.current;c.width=viewport.width;c.height=viewport.height;const render=p.render({canvas:c,viewport});cancel=()=>render.cancel();await render.promise;
 }catch(e){if(!stop)setError(String(e));}})();return()=>{stop=true;cancel?.();destroy?.();};},[file,page]);
 if(!file)return <div className="wx-empty">Load a local PDF drawing. Files stay in this browser.</div>;
 return <><div className="wx-bar"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} / {count||'–'}</span><button disabled={page>=count} onClick={()=>setPage(p=>p+1)}>Next</button></div>{error&&<p role="alert">{error}</p>}<div className="wx-pdf"><canvas ref={canvas}/></div></>;
}
export default function BuildingMVP(){
 const [tab,setTab]=useState<Tab>('model');const sceneHost=useRef<HTMLDivElement>(null);const engine=useRef<BuildingScene|null>(null);
 const [mode,setMode]=useState<Mode>('xray');const [enabled,setEnabled]=useState<Layer[]>(layers.map(l=>l.id));const [floor,setFloor]=useState(0);const [opacity,setOpacity]=useState(12);const [explode,setExplode]=useState(0);
 const [selected,setSelected]=useState('Select a system component');const [model,setModel]=useState('Demonstration office');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [pdf,setPdf]=useState<File|null>(null);const [readings,setReadings]=useState<Reading[]>([]);
 const [project,setProject]=useState('');const [notes,setNotes]=useState('');const [checks,setChecks]=useState<boolean[]>(defaults.map(()=>false));const [saved,setSaved]=useState('');const [mark,setMark]=useState('');
 useEffect(()=>{try{const raw=localStorage.getItem('wise2-building-inspection-v1');if(raw){const d=JSON.parse(raw);if(typeof d.project==='string')setProject(d.project);if(typeof d.notes==='string')setNotes(d.notes);if(Array.isArray(d.checks)&&d.checks.length===defaults.length)setChecks(d.checks.map(Boolean));if(typeof d.mark==='string')setMark(d.mark);}}catch{/* storage unavailable */}},[]);
 useEffect(()=>{if(!sceneHost.current)return;try{engine.current=createBuilding(sceneHost.current,setSelected);}catch(e){setError('3D rendering unavailable: '+String(e));}return()=>{engine.current?.dispose();engine.current=null;};},[]);
 useEffect(()=>{engine.current?.apply({mode,enabled,floor,opacity:opacity/100,exploded:explode/100});},[mode,enabled,floor,opacity,explode,tab]);
 const isDemo=model==='Demonstration office';const latest=readings.at(-1);
 async function loadIfc(file:File){setBusy(true);setError('');try{const {readIfc}=await import('./ifc');const data=await readIfc(file);if(!engine.current)throw Error('3D engine not available');engine.current.setImported(data);setModel(file.name);setSelected('Select an IFC component');}catch(e){setError(String(e));}finally{setBusy(false);}}
 const report=()=>({schema:'wise2-inspection-v1',project,notes,checks:defaults.map((label,i)=>({label,done:checks[i]})),blueprintNote:mark,readings,model,modelSource:isDemo?'demonstration':'user-imported IFC',telemetrySource:readings.length?'user-imported CSV':'none',createdAt:new Date().toISOString()});
 function save(){try{localStorage.setItem('wise2-building-inspection-v1',JSON.stringify({project,notes,checks,mark}));setSaved('Saved to this browser');}catch{setSaved('Unable to save locally. Export report instead.');}}
 return <main className="wx-app">
 <header className="wx-head"><div><div className="wx-brand">WISE² <span> / MATHIS ELECTRIC</span></div><h1>Building Intelligence</h1></div></header>
 <nav className="wx-tabs" aria-label="Workspace">{([['model','3D X-Ray'],['blueprint','Blueprints'],['sensors','Sensors'],['inspection','Inspection']] as [Tab,string][]).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setError('');}}>{label}</button>)}</nav>
 {error&&<div className="wx-error" role="alert">{error}</div>}
 <div className="wx-model" style={{display:tab==='model'?'grid':'none'}}>
 <aside className="wx-panel"><h2>Model explorer</h2><div className="wx-source">{isDemo?'DEMONSTRATION MODEL':'IMPORTED IFC'}</div><strong>{model}</strong>
 <label className="wx-upload">{busy?'Importing…':'Import IFC'}<input type="file" accept=".ifc" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void loadIfc(f);e.target.value='';}}/></label>
 {!isDemo&&<button onClick={()=>{engine.current?.setImported(null);setModel('Demonstration office');}}>Restore demo</button>}
 <h3>System layers</h3>{layers.map(l=><label className="wx-layer" key={l.id}><input type="checkbox" disabled={!isDemo} checked={enabled.includes(l.id)} onChange={()=>setEnabled(a=>a.includes(l.id)?a.filter(x=>x!==l.id):[...a,l.id])}/><i style={{background:l.color}}/>{l.label}</label>)}
 <h3>Floor</h3><select disabled={!isDemo} value={floor} onChange={e=>setFloor(Number(e.target.value))}><option value={0}>All levels</option>{[1,2,3,4].map(n=><option key={n} value={n}>{n===4?'Roof':'Level '+n}</option>)}</select>
 {!isDemo&&<small>Layer and floor filters are available on the demonstration model only.</small>}
 </aside>
 <section className="wx-stage"><div className="wx-bar wx-modes">{([['solid','Solid'],['xray','X-Ray'],['wire','Wireframe'],['systems','Systems']] as [Mode,string][]).map(([id,label])=><button key={id} aria-pressed={mode===id} disabled={!isDemo&&id==='systems'} onClick={()=>setMode(id)}>{label}</button>)}<button onClick={()=>engine.current?.reset()}>Reset view</button></div><div ref={sceneHost} className="wx-canvas"/><div className="wx-stage-caption">Drag to orbit · Scroll / pinch to zoom · Select equipment to inspect</div></section>
 <aside className="wx-panel"><h2>Inspector</h2><p className="wx-selection">{selected}</p><p>Geometry: {isDemo?'Illustrative, not as-built':'Imported from your IFC'}</p><p>Telemetry: {readings.length?'CSV imported; not linked':'Not connected'}</p>
 <label>Shell opacity <strong>{opacity}%</strong><input type="range" min={3} max={55} value={opacity} disabled={!isDemo} onChange={e=>setOpacity(+e.target.value)}/></label>
 <label>Explode levels <input type="range" min={0} max={200} value={explode} disabled={!isDemo} onChange={e=>setExplode(+e.target.value)}/></label>
 <small>Read-only visualization. Never use a demonstration model for installation, isolation or safety decisions.</small></aside>
 </div>
 {tab==='blueprint'&&<section className="wx-content"><div className="wx-bar"><h2>Blueprint viewer</h2><label className="wx-upload">Open PDF<input type="file" accept="application/pdf,.pdf" onChange={e=>{setPdf(e.target.files?.[0]??null);}}/></label></div><PdfView file={pdf}/><label>Drawing observation<textarea value={mark} onChange={e=>setMark(e.target.value)} placeholder="Sheet, location and observation"/></label><button onClick={save}>Save observation</button><span>{saved}</span></section>}
 {tab==='sensors'&&<section className="wx-content"><div className="wx-bar"><h2>Environmental readings</h2><label className="wx-upload">Import CSV<input type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5_000_000)throw Error('CSV exceeds 5 MB');setReadings(parseReadings(await f.text()));setError('');}catch(err){setError(String(err));}e.target.value='';}}/></label></div><p className="wx-source">{readings.length?'IMPORTED DATA · NOT LIVE':'NO SENSOR DATA CONNECTED'}</p><p>CSV header: timestamp,temperatureF,humidity</p><div className="wx-metrics"><div>Temperature<b>{latest?latest.temperatureF+' °F':'—'}</b></div><div>Relative humidity<b>{latest?latest.humidity+' %':'—'}</b></div><div>Samples<b>{readings.length}</b></div></div>{readings.length>0&&<div className="wx-scroll"><table><thead><tr><th>Timestamp (UTC)</th><th>Temperature °F</th><th>Humidity %</th></tr></thead><tbody>{readings.slice(-100).reverse().map((r,i)=><tr key={i}><td>{r.timestamp}</td><td>{r.temperatureF}</td><td>{r.humidity}</td></tr>)}</tbody></table></div>}</section>}
 {tab==='inspection'&&<section className="wx-content"><h2>Site inspection</h2><label>Client / site<input value={project} onChange={e=>setProject(e.target.value)} placeholder="Enter project name"/></label><div className="wx-checks">{defaults.map((label,i)=><label key={label}><input type="checkbox" checked={checks[i]} onChange={()=>setChecks(a=>a.map((v,j)=>j===i?!v:v))}/>{label}</label>)}</div><label>Field notes<textarea value={notes} onChange={e=>setNotes(e.target.value)}/></label><div className="wx-bar"><button onClick={save}>Save local draft</button><button onClick={()=>downloadJSON(report(),'wise2-inspection.json')}>Export report</button><span role="status">{saved}</span></div></section>}
 <footer>WISE² · Spatial systems MVP <span>Read-only · No building controls connected</span></footer></main>;
}
