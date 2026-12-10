/**
 * WISE² Studio — concept preview (static UI mock, no audio engine yet).
 * Every label here is illustrative UI, not a real session, artist or track.
 */

function wave(seed: number, bars = 64, h = 40) {
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const w = 100 / bars;
  let d = '';
  for (let i = 0; i < bars; i++) {
    const env = 0.35 + 0.65 * Math.abs(Math.sin((i / bars) * Math.PI * (1.5 + (seed % 3))));
    const a = Math.max(0.08, rnd() * env) * (h / 2 - 2);
    d += `M${(i * w + w / 2).toFixed(2)} ${(h / 2 - a).toFixed(1)}V${(h / 2 + a).toFixed(1)}`;
  }
  return d;
}

type Clip = { left: number; width: number; label?: string; seed: number };
const LANES: { name: string; sub: string; color: string; clips: Clip[] }[] = [
  { name: 'Drums', sub: 'Producer', color: '#e3b04b', clips: [{ left: 0, width: 46, seed: 3, label: 'Groove A' }, { left: 48, width: 50, seed: 7 }] },
  { name: 'Bass', sub: 'Producer', color: '#45d39a', clips: [{ left: 12, width: 62, seed: 11, label: 'Sub line' }] },
  { name: 'Keys', sub: 'AI draft · v2', color: '#a48bff', clips: [{ left: 0, width: 30, seed: 5, label: 'Generated' }, { left: 32, width: 40, seed: 13 }] },
  { name: 'Vocal', sub: 'Vocalist', color: '#ff8f6b', clips: [{ left: 24, width: 34, seed: 17, label: 'Hook take 4' }, { left: 62, width: 30, seed: 19 }] },
  { name: 'FX / Ear candy', sub: 'Engineer', color: '#7cc7ff', clips: [{ left: 40, width: 18, seed: 23 }, { left: 74, width: 22, seed: 29 }] },
];

export function StudioMockup() {
  return (
    <div className="studio" role="img" aria-label="Concept preview of the WISE² Studio: a multitrack timeline with AI prompt, collaborators, comments, version history and release buttons">
      <div className="top">
        <div className="lights"><i /><i /><i /></div>
        <div className="sess">Untitled session <span>· 92 BPM · F minor</span></div>
        <div className="presence">
          <span>3 in session</span>
          <div className="avs">
            <b style={{ background: '#e3b04b' }}>P</b>
            <b style={{ background: '#ff8f6b' }}>V</b>
            <b style={{ background: '#7cc7ff' }}>E</b>
          </div>
        </div>
      </div>
      <div className="body">
        <div className="tl">
          <div className="transport">
            <span className="pl">▶</span>
            <span className="time">01:12.4</span>
            <span>/ 02:30</span>
            <span style={{ marginLeft: 'auto' }}>Loop · Metronome · Rec</span>
          </div>
          <div className="ruler"><div style={{ borderRight: '1px solid var(--line)' }} /><div className="marks">{['0:00', '0:30', '1:00', '1:30', '2:00', '2:30'].map((m) => <span key={m}>{m}</span>)}</div></div>
          <div className="lanes">
            {LANES.map((l) => (
              <div className="lane" key={l.name}>
                <div className="name"><b>{l.name}</b><small>{l.sub}</small></div>
                <div className="clips">
                  {l.clips.map((c, i) => (
                    <div key={i} className="clip" style={{ left: `${c.left}%`, width: `${c.width}%`, borderColor: `${l.color}66`, background: `${l.color}14` }}>
                      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d={wave(c.seed)} stroke={l.color} strokeWidth="0.9" opacity="0.85" /></svg>
                      {c.label && <em style={{ color: l.color }}>{c.label}</em>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="playhead" aria-hidden="true" />
            <span className="cursor" style={{ left: 'calc(150px + 52%)', top: 150, background: '#ff8f6b' }}>Vocalist</span>
          </div>
        </div>
        <div className="side">
          <div className="pane">
            <h5>Generate</h5>
            <div className="prompt">Describe your track…</div>
            <div className="chips">
              <span className="chip on">Genre</span><span className="chip on">Mood</span><span className="chip on">Length 2:30</span><span className="chip">Stems</span>
            </div>
            <div className="gen">Generate draft</div>
          </div>
          <div className="pane">
            <h5>Comments</h5>
            <div className="cmt"><b style={{ background: '#e3b04b' }}>P</b><span>Tighten the hook at 0:42</span></div>
            <div className="cmt"><b style={{ background: '#7cc7ff' }}>E</b><span>Bass ducking on the drop?</span></div>
          </div>
          <div className="pane" style={{ borderBottom: 0 }}>
            <h5>Versions</h5>
            <div className="ver cur"><span>v3 · Hook rewrite</span><span>now</span></div>
            <div className="ver"><span>v2 · AI keys draft</span><span>12m</span></div>
            <div className="ver"><span>v1 · Session start</span><span>1h</span></div>
          </div>
        </div>
      </div>
      <div className="foot">
        <span className="splits">Credits &amp; splits captured from this session · Revenue share: TBD</span>
        <span className="act">Send to podcast</span>
        <span className="act st">Release to The Station</span>
        <span className="act live">● Go live</span>
      </div>
    </div>
  );
}
