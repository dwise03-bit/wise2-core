import { useEffect,useRef,useState } from 'react';
import { downloadJSON } from './data';
type Point={x:number;y:number};
type Annotation={page:number;type:'pin'|'measure';a:Point;b?:Point;text:string;feet?:number};
type Calibration={page:number;feetPerUnit:number;a:Point;b:Point};
type Tool='pin'|'calibrate'|'measure';
const distance=(a:Point,b:Point,w:number,h:number)=>Math.hypot((b.x-a.x)*w,(b.y-a.y)*h);
export default function BlueprintView({file}:{file:File|null}){
 const canvas=useRef<HTMLCanvasElement>(null);const [error,setError]=useState('');const [page,setPage]=useState(1);const [count,setCount]=useState(0);
 const [dimensions,setDimensions]=useState({w:0,h:0});const [annotations,setAnnotations]=useState<Annotation[]>([]);
 const [calibrations,setCalibrations]=useState<Calibration[]>([]);const [tool,setTool]=useState<Tool>('pin');const [first,setFirst]=useState<Point|null>(null);
 const [label,setLabel]=useState('');const [reference,setReference]=useState('');const [status,setStatus]=useState('');
 useEffect(()=>{setPage(1);setCount(0);setAnnotations([]);setCalibrations([]);setFirst(null);setDimensions({w:0,h:0});setStatus('');},[file]);
 useEffect(()=>{setFirst(null);setDimensions({w:0,h:0});if(!file)return;let stop=false;let destroy:(()=>void)|undefined;let cancel:(()=>void)|undefined;
 (async()=>{try{setError('');const pdf=await import('pdfjs-dist');const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');pdf.GlobalWorkerOptions.workerSrc=worker.default;
 if(file.size>75*1024*1024)throw Error('PDF exceeds 75 MB limit');
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())});destroy=()=>{void task.destroy();};const doc=await task.promise;if(stop)return;setCount(doc.numPages);const p=await doc.getPage(Math.min(page,doc.numPages));if(stop||!canvas.current)return;
 const original=p.getViewport({scale:1});const scale=Math.min(1.7,2200/Math.max(original.width,original.height));const viewport=p.getViewport({scale});const c=canvas.current;c.width=viewport.width;c.height=viewport.height;const render=p.render({canvas:c,viewport});cancel=()=>render.cancel();await render.promise;if(!stop)setDimensions({w:original.width,h:original.height});
 }catch(e){if(!stop)setError(String(e));}})();return()=>{stop=true;cancel?.();destroy?.();};},[file,page]);
 const calibration=calibrations.find(c=>c.page===page);
 function click(p:Point){if(!dimensions.w)return;setStatus('');if(tool==='pin'){setAnnotations(a=>[...a,{page,type:'pin',a:p,text:label.trim()||'Observation'}]);setLabel('');return;}
 if(tool==='measure'&&!calibration){setStatus('Calibrate this page first.');return;}
 if(tool==='calibrate'&&(!Number.isFinite(Number(reference))||Number(reference)<=0)){setStatus('Enter a positive reference length in feet.');return;}
 if(!first){setFirst(p);setStatus('Select the second endpoint.');return;}
 const length=distance(first,p,dimensions.w,dimensions.h);if(length<.01){setStatus('Endpoints must differ.');return;}
 if(tool==='calibrate'){const feetPerUnit=Number(reference)/length;setCalibrations(c=>[...c.filter(a=>a.page!==page),{page,feetPerUnit,a:first,b:p}]);setAnnotations(a=>a.filter(x=>x.page!==page||x.type!=='measure'));setStatus('Page calibrated. Previous measurements on this page cleared.');}
 else if(calibration){const feet=length*calibration.feetPerUnit;setAnnotations(a=>[...a,{page,type:'measure',a:first,b:p,text:label.trim()||'Measured distance',feet}]);setStatus(feet.toFixed(2)+' ft (estimated)');setLabel('');}
 setFirst(null);}
 if(!file)return <div className="wx-empty">Load a local PDF drawing. Files stay in this browser.</div>;
 const w=dimensions.w||1,h=dimensions.h||1;
 return <><div className="wx-bar"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} / {count||'–'}</span><button disabled={page>=count} onClick={()=>setPage(p=>p+1)}>Next</button></div>
 <div className="wx-bar">{(['pin','calibrate','measure'] as Tool[]).map(t=><button key={t} aria-pressed={tool===t} onClick={()=>{setTool(t);setFirst(null);setStatus('');}}>{t==='pin'?'Place observation':t==='calibrate'?'Calibrate scale':'Measure distance'}</button>)}<button onClick={()=>{setAnnotations(a=>{const i=a.map(x=>x.page).lastIndexOf(page);return i<0?a:a.filter((_,j)=>j!==i);});}}>Undo latest</button><button onClick={()=>downloadJSON({schema:'wise2-blueprint-v1',file:file.name,calibrations,annotations},'wise2-blueprint-markup.json')}>Export markup</button></div>
 <div className="wx-bar">{tool==='calibrate'?<label>Reference length (ft)<input type="number" min="0.01" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Known drawing dimension"/></label>:<label>Observation or label<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="Optional label"/></label>}<span className="wx-source">{calibration?'PAGE CALIBRATED':'NOT CALIBRATED'}</span></div>
 <p>{tool==='pin'?'Click the drawing to place an observation.':'Choose two endpoints on the drawing.'} Measurements are estimates; verify drawing scale and actual site conditions.</p><div role="status">{status}</div>{error&&<p role="alert">{error}</p>}
 <div className="wx-pdf"><div className="wx-sheet"><canvas ref={canvas}/><svg aria-label="Drawing markup surface" role="img" viewBox={'0 0 '+w+' '+h} preserveAspectRatio="none" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();click({x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))});}} style={{display:dimensions.w?'block':'none'}}>
 {calibration&&<line x1={calibration.a.x*w} y1={calibration.a.y*h} x2={calibration.b.x*w} y2={calibration.b.y*h} stroke="#0075e9" strokeWidth={2} strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>}
 {annotations.filter(a=>a.page===page).map((a,i)=><g key={i}>{a.b&&<line x1={a.a.x*w} y1={a.a.y*h} x2={a.b.x*w} y2={a.b.y*h} stroke="#e03745" strokeWidth={2} vectorEffect="non-scaling-stroke"/>}<circle cx={a.a.x*w} cy={a.a.y*h} r={Math.max(w,h)*.009} fill="#e03745"/><text x={(a.b?(a.a.x+a.b.x)/2:a.a.x)*w+5} y={(a.b?(a.a.y+a.b.y)/2:a.a.y)*h-5} fill="#ad172d" fontSize={Math.max(w,h)*.023} fontWeight="700">{a.feet!==undefined?a.feet.toFixed(2)+' ft':i+1}</text></g>)}
 {first&&<circle cx={first.x*w} cy={first.y*h} r={Math.max(w,h)*.008} fill="#0075e9"/>}</svg></div></div>
 <div className="wx-bar"><strong>Page observations ({annotations.filter(a=>a.page===page).length})</strong></div>{annotations.filter(a=>a.page===page).map((a,i)=><div key={i} className="wx-annotation">{i+1}. {a.text}{a.feet!==undefined?' — '+a.feet.toFixed(2)+' ft':''}</div>)}</>;
}
