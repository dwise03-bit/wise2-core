import { useEffect, useRef, useState } from 'react';
import { readHvacSnapshot, type Snapshot } from '../lib/hvacSnapshotAdapter';
export function HvacSnapshotPanel({onClose}:{onClose:()=>void}) {
  const [origin,setOrigin]=useState('https://api.wise2.net');
  const [node,setNode]=useState('pocket-node-05');
  const [token,setToken]=useState('');
  const [result,setResult]=useState<Snapshot|null>(null);
  const [busy,setBusy]=useState(false);
  const abort=useRef<AbortController|null>(null);
  useEffect(()=>()=>abort.current?.abort(),[]);
  const probe=async()=>{
    abort.current?.abort();
    const request=new AbortController(); abort.current=request;
    const timeout=window.setTimeout(()=>request.abort(),10000);
    setResult(null);setBusy(true);
    const value=await readHvacSnapshot(origin,node.trim(),token,request.signal);
    window.clearTimeout(timeout);
    if(abort.current===request) {setResult(value);setToken('');setBusy(false);}
  };
  return <div role="dialog" aria-modal="true" aria-label="Authenticated HVAC snapshot" className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3">
    <div className="w-full max-w-lg max-h-[90dvh] overflow-auto rounded-2xl border border-cyan-400/30 bg-[#0B0E14] p-5 text-white">
      <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold text-cyan-300">Physical telemetry</h2><button type="button" onClick={onClose} className="rounded border border-white/20 px-3 py-2">Close</button></div>
      <p className="mt-3 text-xs text-gray-300">Read-only WISE² snapshot. The 3D training scene and quotes stay simulated. Live measurements are not mapped to equipment until a technician validates the asset binding.</p>
      <form onSubmit={e=>{e.preventDefault();void probe()}} className="mt-4 space-y-3">
        <label className="block text-xs">WISE² API<select value={origin} onChange={e=>setOrigin(e.target.value)} className="mt-1 w-full rounded border border-white/20 bg-[#131B29] p-2"><option>https://api.wise2.net</option><option>https://www.wise2.net</option><option>https://hvac.wise2.net</option></select></label>
        <label className="block text-xs">Authorized node ID<input required maxLength={100} value={node} onChange={e=>setNode(e.target.value)} className="mt-1 w-full rounded border border-white/20 bg-[#131B29] p-2"/></label>
        <label className="block text-xs">Existing WISE² read token<input type="password" required autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} className="mt-1 w-full rounded border border-white/20 bg-[#131B29] p-2"/></label>
        <p className="text-[11px] text-gray-400">The token is held only during the request, then cleared. Never enter a password.</p>
        <button disabled={busy||!token||!node.trim()} type="submit" className="w-full rounded bg-cyan-400 p-2 font-semibold text-black disabled:opacity-40">{busy?'Checking…':'Read authorized snapshot'}</button>
      </form>
      {result&&<div role="status" className="mt-4 rounded border border-white/20 p-3"><div className="font-mono text-cyan-300">{result.state}</div>{result.reason&&<p className="mt-1 text-xs text-gray-300">{result.reason}</p>}{result.capturedAt&&<p className="text-xs">Captured: {result.capturedAt}</p>}{Object.entries(result.readings).map(([key,m])=><div key={key} className="flex justify-between py-1 text-sm"><span>{key}</span><span>{m.value} {m.unit}</span></div>)}</div>}
    </div>
  </div>;
}
