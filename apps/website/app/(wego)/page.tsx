import Link from 'next/link';
import { BRAND } from '@/lib/wego/content';

const TICKER = ['Talent', 'Bookings', 'Brand deals', 'Advertising', 'Marketing', 'Media', 'Branding', 'Music'];
import { LivePlayer } from '@/components/wego/LivePlayer';
import { CtaBand, Doors, RecordsBand, Roster, Services, StationSection, Steps, Story, StudioSection, SecHead } from '@/components/wego/Sections';

export const metadata = { alternates: { canonical: 'https://wise2.net' } };

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="wrap grid">
          <div>
            <p className="eyebrow"><i />WISE² Management · {BRAND.tagline}</p>
            <h1 id="hero-h" className="display"><em>We go live.</em></h1>
            <p className="lede">An in-house management company, studio and label. We sign talent, build brands, make the music and put it on air across streams, podcasts and campaigns. All under one roof.</p>
            <div className="ctas">
              <Link href="/records#access" className="btn primary">Start creating <span className="arr">→</span></Link>
              <Link href="/bookings" className="btn">Book the studio</Link>
              <Link href="/partner" className="link" style={{ marginLeft: 6 }}>Partner with us →</Link>
            </div>
            <p className="meta"><span><b>Wise Two Records</b> · label</span><span><b>The Station</b> · live &amp; podcasts</span><span><b>The Hive</b> · talent</span></p>
          </div>
          <LivePlayer />
        </div>
      </section>
      <div className="ticker" aria-label="Service lines"><div className="wrap">{TICKER.map((t) => <span key={t}>{t}</span>)}</div></div>
      <Doors />
      <Services />
      <StudioSection />
      <RecordsBand />
      <StationSection />
      <Roster />
      <section className="sec" aria-label="How it works for artists">
        <div className="wrap">
          <SecHead eyebrow="How it works for artists" title={<>Apply. Try out. <em>Get signed.</em></>} lede={<>We get it out the mud, and we sign people who do the same. Every artist on the roster came through the same door.</>} />
          <Steps />
          <div className="mt40"><Link href="/join" className="btn gold">Apply to the roster <span className="arr">→</span></Link></div>
        </div>
      </section>
      <Story />
      <CtaBand />
    </>
  );
}
