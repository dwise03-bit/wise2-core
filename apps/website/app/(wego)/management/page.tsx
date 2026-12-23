import Link from 'next/link';
import { CtaBand, Services } from '@/components/wego/Sections';

export const metadata = { title: 'Services', description: 'Talent management, bookings, brand deals, advertising and media buying, marketing, media production, branding and music production, all in-house at WISE² Management.' };

export default function ManagementPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow"><i />WISE² Management · Services</p>
          <h1>The whole stack. <em>In-house.</em></h1>
          <p className="lede">Most brands and artists juggle a manager, an agency, a studio, a media buyer and a designer. We are all of them, under one roof, with one team accountable for the result.</p>
          <div className="ctas">
            <Link href="/partner#start" className="btn primary">Start a campaign <span className="arr">→</span></Link>
            <Link href="/bookings" className="btn">Make a booking</Link>
            <Link href="/records#commission" className="btn">Commission music</Link>
          </div>
        </div>
      </section>
      <Services heading={false} />
      <section className="sec" aria-label="Brand system">
        <div className="wrap split">
          <div>
            <p className="eyebrow" style={{ marginBottom: 20 }}><i />One brand system</p>
            <h2 className="h2">Every channel, <em>one identity.</em></h2>
          </div>
          <div>
            <p className="lede">The studio, the label, every show, every stream channel and every artist runs on one brand system. When we build your brand, it plugs straight into the same ad-to-media stack: creative, placement, production and broadcast.</p>
            <div className="mt24" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="tag gold">WISE² · Hive · Records</span><span className="tag green">The Station · Podcasts</span><span className="tag violet">WISE² Studio</span><span className="tag">Your brand</span>
            </div>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
