'use client';

import { useEffect, useState } from 'react';
import { LIVE, SCHEDULE } from '@/lib/wego/content';

/**
 * Live channel slot.
 * - Off air by default (no stream source configured).
 * - Set NEXT_PUBLIC_WISE2_LIVE_EMBED_URL (e.g. self-hosted Owncast /embed/video)
 *   and NEXT_PUBLIC_WISE2_LIVE_STATUS_URL (Owncast /api/status) to go live.
 */
export function LivePlayer({ compact = false }: { compact?: boolean }) {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    if (!LIVE.statusUrl) return;
    let stop = false;
    const check = async () => {
      try {
        const r = await fetch(LIVE.statusUrl, { cache: 'no-store' });
        const j = await r.json();
        if (!stop) setOnline(Boolean(j?.online));
      } catch {
        if (!stop) setOnline(false);
      }
    };
    check();
    const t = setInterval(check, 30000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const next = SCHEDULE[0];
  const showEmbed = online && LIVE.embedUrl;

  return (
    <div className="player" id="live">
      <div className="bar">
        <span className="l"><span className={`dot${online ? ' on' : ''}`} aria-hidden="true" /> The Station · Live channel</span>
        <span>{online ? 'On air now' : 'Off air'}</span>
      </div>
      <div className="screen">
        {showEmbed ? (
          <iframe src={LIVE.embedUrl} title="WISE² live channel" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
        ) : (
          <>
            <img src="/stills/wise2-studio-floor.webp" alt="The WISE² studio floor at night" width={960} height={540} />
            <div className="shade" />
            <span className={`badge${online ? ' live' : ''}`}><span className={`dot${online ? ' on' : ''}`} aria-hidden="true" />{online ? 'Live' : 'Off air'}</span>
            <span className="wm">WISE<sup>2</sup></span>
            <div className="cap">
              <div className="k">{next ? 'Next broadcast' : 'The Station'}</div>
              <div className="t">{next ? next.title : <>Going live <em>soon.</em></>}</div>
            </div>
          </>
        )}
      </div>
      {!compact && (
        <>
          <div className="ctrl" aria-hidden="true">
            <span className="play">▶</span>
            <span className="track" />
            <span>{online ? 'LIVE' : '--:--'}</span>
          </div>
          <div className="nextup">
            <div><div className="k">Next up</div>{next ? `${next.when} · ${next.channel}` : 'Schedule opening soon'}</div>
            <div><div className="k">Podcasts</div>First shows coming soon</div>
          </div>
        </>
      )}
    </div>
  );
}
