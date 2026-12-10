'use client';

import { useEffect, useRef, useState } from 'react';
import { BrandEcosystemHomepage } from './BrandEcosystemHomepage';
import { ExperienceGate, HiveArrival } from './ExperienceGate';
import { WiseSquaredRain } from './WiseSquaredRain';

// Creator-supplied edited video uploaded October 22, 2026; use this as the entrance film.
// Do not substitute the previous five-scene Higgsfield montage.
const OFFICIAL_INTRO = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3G8Nn9NFwKLGqBbTrrVrvDTpJm0/0cc916c8-ef76-468e-9e88-93b799075c3d.mp4';
// Self-hosted, web-optimised re-encode of the same film (faststart, ~9 MB vs 25 MB) with a poster
// frame. The CloudFront original stays as a second <source> so the intro still plays if this
// file is ever missing from a deploy.
const INTRO_LOCAL = '/media/wise2-intro.mp4';
const INTRO_POSTER = '/media/wise2-intro-poster.jpg';
const CDN_BASE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3G8Nn9NFwKLGqBbTrrVrvDTpJm0';
const AUDIO_TRACKS = {
  buku: `${CDN_BASE}/ubuntu-go-buku.mp3`,
  villain: `${CDN_BASE}/wise2-main-theme.mp3`,
};

export function CinematicHomepageExperience() {
  const [mode, setMode] = useState<'station' | 'hive' | null>(null);
  const [entered, setEntered] = useState(false);
  const [muted, setMuted] = useState(true);
  const [, setSoundReady] = useState(false);
  const soundtrack = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  // Autoplay can be refused (iOS Low Power Mode, data saver, reduced motion). When that happens the
  // poster frame stays on screen and the visitor gets a clear "Play intro" button instead of a black box.
  const [needsTap, setNeedsTap] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  const enter = () => {
    if (transitioning || entered) return;
    setTransitioning(true);
    setPlaying(false);
    video.current?.pause();
    // Soundtrack stays mounted and keeps its timeline through the visual transition.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => { setEntered(true); setTransitioning(false); }, reducedMotion ? 0 : 650);
  };

  useEffect(() => {
    if (entered) return;
    const el = video.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduced || conn?.saveData) {
      el.pause();
      setPlaying(false);
      setNeedsTap(true);
      return;
    }
    el.play().then(() => { setPlaying(true); setNeedsTap(false); })
      .catch(() => { setPlaying(false); setNeedsTap(true); });
  }, [entered]);

  const enableSound = () => {
    const track = soundtrack.current;
    if (!track) return;
    track.muted = false;
    setMuted(false);
    track.play().then(() => { setSoundReady(true); })
      .catch(() => { setSoundReady(false); });
  };

  useEffect(() => {
    const track = soundtrack.current;
    if (!track) return;
    // Try audible autoplay. Browsers that disallow it fall back to muted playback
    // on the same timeline, so a later Enable music click does not restart the song.
    track.muted = false;
    track.play().then(() => { setMuted(false); setSoundReady(true); })
      .catch(() => {
        track.muted = true;
        setMuted(true);
        track.play().then(() => setSoundReady(true)).catch(() => setSoundReady(false));
      });
  }, []);

  const soundLayer = (
    <audio ref={soundtrack} src={AUDIO_TRACKS.villain} preload="auto" loop
      muted={muted} onPlay={() => setSoundReady(true)}
      onError={() => setSoundReady(false)} aria-label="WISE² original soundtrack" />
  );

  const soundControl = (
    <button type="button"
      className="rounded-md border border-[#65ffa9]/70 bg-[#00150f]/90 px-4 py-3 text-xs font-bold text-[#c4ffda]"
      onClick={() => {
        if (muted) enableSound();
        else { if (soundtrack.current) soundtrack.current.muted = true; setMuted(true); }
      }}>{muted ? 'Enable music' : 'Mute music'}</button>
  );

  if (entered && mode === null) return <>{soundLayer}<ExperienceGate onChoose={setMode} /></>;
  if (entered && mode === 'hive') return <>{soundLayer}<HiveArrival onBack={() => setMode(null)} /></>;

  const page = entered ? <div id="wise2-website" className="animate-in fade-in duration-700 motion-reduce:animate-none">
      <div className="relative z-50 flex flex-wrap items-center justify-end gap-2 bg-[#071511] px-4 py-3">
        {soundControl}
        <button
          onClick={() => { setFailed(false); setMode(null); setEntered(false); }}
          className="rounded-full border border-[#65ffa9] bg-[#071511]/95 px-5 py-3 text-xs font-bold tracking-wider text-[#65ffa9] shadow-xl"
        >↺ Replay intro</button>
      </div>
      <BrandEcosystemHomepage />
      <WiseSquaredRain />
    </div> : <main className={`relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#020606] text-white transition-opacity duration-700 ${transitioning ? 'opacity-0' : 'opacity-100'}`}>
    {/* Blurred poster fills the letterbox on portrait phones so the film never floats in a black void. */}
    <div aria-hidden="true" className="absolute inset-0 scale-110 bg-cover bg-center opacity-50 blur-2xl"
      style={{ backgroundImage: `url(${INTRO_POSTER})` }} />
    <video
      ref={video}
      className="absolute inset-0 h-full w-full bg-transparent object-contain landscape:object-cover"
      autoPlay muted playsInline preload="auto" poster={INTRO_POSTER}
      onEnded={enter}
      onPlay={() => { setPlaying(true); setNeedsTap(false); }}
      onPause={() => setPlaying(false)}
      onError={() => { setFailed(true); setPlaying(false); }}
      aria-label="WISE² official cinematic subway intro"
    >
      <source src={INTRO_LOCAL} type="video/mp4" />
      <source src={OFFICIAL_INTRO} type="video/mp4" />
    </video>
    {needsTap && !failed && <button type="button"
      className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#65ffa9] bg-[#00150f]/90 px-8 py-4 text-sm font-bold tracking-wider text-[#c4ffda] shadow-2xl"
      onClick={() => { video.current?.play().then(() => { setPlaying(true); setNeedsTap(false); }).catch(() => setNeedsTap(true)); }}>▶ Play intro</button>}
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/60" />
    <div className="absolute left-5 top-6 z-10 sm:left-10 sm:top-9">
      <span className="text-xl font-black tracking-widest text-[#65ffa9]">WISE²</span>
      <p className="mt-1 text-[11px] uppercase tracking-[.25em] text-white/75">Two minds. One vision.</p>
    </div>
    <div className="absolute inset-x-5 top-24 z-10 flex flex-wrap justify-end gap-2 sm:inset-x-auto sm:right-10 sm:top-9">
      {soundControl}
      <button className="rounded-md border border-[#65ffa9]/70 bg-[#00150f]/85 px-4 py-3 text-xs font-bold text-[#c4ffda]" onClick={() => { const el = video.current; if (!el) return; if (el.paused) el.play().catch(() => setPlaying(false)); else el.pause(); }}>{playing ? 'Pause' : 'Play'}</button>
      <button className="rounded-md border border-[#65ffa9]/70 bg-[#00150f]/85 px-4 py-3 text-xs font-bold text-[#c4ffda]" onClick={enter}>Skip intro →</button>
    </div>
    <div className="absolute bottom-8 left-5 right-5 z-10 flex flex-wrap items-end justify-between gap-4 sm:left-10 sm:right-10">
      <div><p className="text-xs font-bold uppercase tracking-[.25em] text-[#65ffa9]">WISE² · THE EXPERIENCE</p>
        {failed ? <p role="alert" className="mt-3 text-sm text-amber-200">Intro temporarily unavailable. Enter the website below.</p> : <p className="mt-2 text-sm text-white/80">Follow IMP into the WISE² world.</p>}
      </div>
      <button onClick={enter} className="rounded-md border border-[#65ffa9] bg-[#00150f]/90 px-5 py-3 text-sm font-bold text-[#c4ffda]">Enter WISE² →</button>
    </div>
  </main>;
  return <>
    {soundLayer}
    {page}
  </>;
}
