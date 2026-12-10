import Link from 'next/link';
import { LivePlayer } from '@/components/wego/LivePlayer';
import { Schedule, SecHead, Shows } from '@/components/wego/Sections';
import { getEpisodes } from '@/lib/wego/rss';

export const metadata = { title: 'The Station · Live & podcasts', description: 'The Station: the WISE² live channel, broadcast schedule, podcasts and episode archive. We go live.' };

export default async function PodcastsPage() {
  const episodes = await getEpisodes();
  return (
    <>
      <section className="phead" style={{ ['--glow' as string]: 'rgba(69,211,154,.14)' }}>
        <div className="wrap hero" style={{ padding: 0 }}>
          <div className="grid">
            <div>
              <p className="eyebrow green"><i />The Station · Streams &amp; podcasts</p>
              <h1>We go <em className="green">live.</em></h1>
              <p className="lede">The WISE² live channel and podcasts, produced in our own studio. Watch live sessions, catch up on episodes, or book airtime for your brand.</p>
              <div className="ctas"><Link href="/partner" className="btn primary">Sponsor a show <span className="arr">→</span></Link><Link href="/bookings" className="btn">Book a recording</Link></div>
            </div>
            <LivePlayer />
          </div>
        </div>
      </section>
      <section className="sec" aria-label="Schedule">
        <div className="wrap">
          <SecHead color="var(--green)" eyebrow="Live hub" title={<>What’s live, <em>what’s next.</em></>} />
          <Schedule />
        </div>
      </section>
      <section className="sec" aria-label="Shows">
        <div className="wrap">
          <SecHead color="var(--green)" eyebrow="Shows" title={<>WISE² <em>originals.</em></>} lede="Every show is produced in-house. The first shows are in production." />
          <Shows />
        </div>
      </section>
      <section className="sec" id="archive" aria-label="Episode archive">
        <div className="wrap">
          <SecHead color="var(--green)" eyebrow="Episode archive" title={<>Every <em>episode.</em></>} lede="Subscribe links and the full archive appear here as soon as the first episode is published." />
          {episodes.length ? (
            episodes.map((e, i) => (
              <div className="ep" key={e.title + i}>
                <span className="no">{String(episodes.length - i).padStart(2, '0')}</span>
                <span className="t" style={{ color: 'var(--ink)' }}>{e.title}<small>{e.date}</small></span>
                {e.audio ? <a className="link" href={e.audio}>Listen →</a> : e.link ? <a className="link" href={e.link}>Open →</a> : null}
              </div>
            ))
          ) : (
            [1, 2, 3].map((n) => (
              <div className="ep" key={n}><span className="no">{String(n).padStart(2, '0')}</span><span className="t">Episode coming soon<small>Not yet published</small></span><span className="tag">Coming soon</span></div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
