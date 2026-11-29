"use client";
import {useState} from "react";
export default function VoiceIQ(){
 const [topic,setTopic]=useState(""); const [voice,setVoice]=useState("Piper"); const [draft,setDraft]=useState(""); const [consent,setConsent]=useState(false);
 return <main style={{minHeight:"100vh",background:"#07111f",color:"#eef6ff",padding:"5vw",fontFamily:"system-ui"}}>
 <small>WISE² / SOUND LABS</small><h1 style={{fontSize:"clamp(36px,7vw,80px)",color:"#38bdf8"}}>VOICE IQ</h1><p>Creator intelligence and voice production workspace.</p><p>Local planning MVP • Live analytics and inference not connected</p>
 <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:20}}>
 {["Creator IQ","Voice Lab","Content Radar","Script Engine","Sound Labs","Publishing Hub"].map(x=><article key={x} style={{padding:24,border:"1px solid #28445f",borderRadius:16}}><h2>{x}</h2><p>{x==="Script Engine"?"Create a local planning outline below.":"Integration pending"}</p></article>)}
 </section><h2>Content planner</h2><label>Topic <input value={topic} onChange={e=>setTopic(e.target.value)} /></label><button disabled={!topic.trim()} onClick={()=>setDraft("Topic: "+topic.trim()+"\nHook: Introduce the problem.\nBody: Explain three useful points with evidence.\nClose: Summarize and suggest a next step.")}>Create outline</button><textarea aria-label="Editable outline" value={draft} onChange={e=>setDraft(e.target.value)} style={{display:"block",width:"100%",minHeight:160,marginTop:16}}/>
 <h2>Voice configuration</h2><select aria-label="Proposed voice engine" value={voice} onChange={e=>setVoice(e.target.value)}>{["Piper","OpenVoice","XTTS","RVC"].map(x=><option key={x}>{x}</option>)}</select><p><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I own or have permission to use the voice.</label></p><p>{consent?"Consent declared locally; server verification required.":"Voice generation requires authorization."}</p><button disabled>Generate audio — backend not connected</button>
 </main>
}
