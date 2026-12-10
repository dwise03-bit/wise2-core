import type React from 'react';
import Link from 'next/link';
import { ARTIST_STEPS, BRAND, RELEASES, ROSTER, SCHEDULE, SERVICE_LINES, SHOWS } from '@/lib/wego/content';
import { StudioMockup } from './StudioMockup';

export function SecHead({ eyebrow, title, lede, color }: { eyebrow: string; title: React.ReactNode; lede?: React.ReactNode; color?: string }) {
  return (
    <div className="sechead" style={color ? ({ ['--acc' as string]: color } as React.CSSProperties) : undefined}>
      <div>
        <p className="eyebrow" style={color ? { color } : undefined}><i />{eyebrow}</p>
        <h2 className="h2">{title}</h2>
      </div>
      {lede && <p className="lede">{lede}</p>}
    </div>
  );
}

export function Doors() {
  return (
    <section className="sec" aria-labelledby="doors-h">
      <div className="wrap">
        <SecHead eyebrow="Two ways in" title={<span id="doors-h">One house. <em>Two doors.</em></span>} lede="Come up through The Hive, or tune in at The Station. Everything behind both doors is made in-house." />
        <div className="doors">
          <Link href="/join" className="door hive">
            <div className="hex" aria-hidden="true" />
            <div className="top"><span className="tag gold">01 · The Hive</span><span className="gold" aria-hidden="true" style={{ fontSize: 26 }}>⬡</span></div>
            <div className="body">
              <h3>The Hive</h3>
              <p>Where talent comes in. Apply, try out in a Studio session, and get signed to the in-house roster under Wise Two Records.</p>
              <ul><li className="tag">Apply</li><li className="tag">Studio tryout</li><li className="tag">Get signed</li></ul>
              <span className="btn gold">Apply to the roster <span className="arr">→</span></span>
            </div>
          </Link>
          <Link href="/podcasts" className="door station">
            <div className="rails" aria-hidden="true" />
            <div className="top"><span className="tag green">02 · The Station</span><span className="green" aria-hidden="true" style={{ fontSize: 26 }}>⌁</span></div>
            <div className="body">
              <h3>The Station</h3>
              <p>Where it goes out. The live studio, streams and podcasts. Watch, listen, or book airtime for your brand.</p>
              <ul><li className="tag">Live channel</li><li className="tag">Podcasts</li><li className="tag">Schedule</li></ul>
              <span className="btn">Enter the Station <span className="arr">→</span></span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Services({ heading = true }: { heading?: boolean }) {
  return (
    <section className="sec" id="services" aria-label="Services">
      <div className="wrap">
        {heading && <SecHead eyebrow="WISE² Management · Full stack" title={<>Talent to <em>airtime.</em> One roof.</>} lede="Eight service lines, one in-house team. We sign it, brand it, produce it, promote it and put it on air. Brands and clients are our customers. We run the work." />}
        <div className="svc">
          {SERVICE_LINES.map((s) => (
            <article key={s.id} id={s.id}>
              <span className="n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.line}</p>
              <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <Link href={s.cta.href} className="link">{s.cta.label} <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function StudioSection({ withHead = true }: { withHead?: boolean }) {
  return (
    <section className="sec" id="studio" aria-label="WISE² Studio">
      <div className="wrap">
        {withHead && <SecHead color="var(--violet)" eyebrow="WISE² Studio · Invite-only preview" title={<>Make it here. <em>Release it everywhere.</em></>} lede={<>A shared studio in the browser: a multitrack timeline, AI-assisted drafts, live collaborators, comments and versions, with one click to The Station. Opening invite-only to a tight roster.</>} />}
        <p className="concept" style={{ marginBottom: 14 }}><span className="dot" style={{ background: 'var(--violet)' }} /> Concept preview, not live software yet</p>
        <StudioMockup />
        <div className="flow">
          <div><p className="k">01 · Create</p><h4>Solo, AI-assisted or in session</h4><p>Start alone, draft with AI on our own hardware, or open a live session with the team.</p></div>
          <div><p className="k">02 · Release</p><h4>To the Station and beyond</h4><p>Push to the live channel, a podcast or a stream package, then out to streaming platforms.</p></div>
          <div><p className="k">03 · Credited</p><h4>Credits &amp; splits, captured</h4><p>Who played, wrote and produced is recorded from the session itself. Revenue share: TBD.</p></div>
        </div>
        <div className="mt40" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/records#access" className="btn primary">Request access <span className="arr">→</span></Link>
          <Link href="/join" className="btn">Apply to the roster</Link>
        </div>
      </div>
    </section>
  );
}

export function Catalog() {
  const items = RELEASES.length ? RELEASES : null;
  return (
    <div className="cat" id="catalog">
      {items
        ? items.map((r) => (
            <article className="rel" key={r.title}>
              <div className="art"><span className="tag rslot">{r.type}</span><div className="lbl"><b>{r.title}</b>{r.date}</div></div>
              <div className="meta"><div className="t">{r.title}</div><dl>{r.credits.flatMap((c) => [<dt key={`${c.role}-t`}>{c.role}</dt>, <dd key={`${c.role}-d`}>{c.name}</dd>])}</dl></div>
            </article>
          ))
        : [0, 1, 2, 3].map((i) => (
            <article className="rel" key={i} aria-label="Release slot, coming soon">
              <div className="art"><span className="tag rslot">{i % 2 ? 'Commission' : 'Original'}</span><div className="lbl"><b>Coming soon</b>Catalog opening</div></div>
              <div className="meta"><div className="t">Release {String(i + 1).padStart(2, '0')}</div><dl><dt>Producer</dt><dd>—</dd><dt>Artist</dt><dd>—</dd><dt>Writer</dt><dd>—</dd></dl></div>
            </article>
          ))}
    </div>
  );
}

export function RecordsBand() {
  return (
    <section className="sec" aria-label="Wise Two Records">
      <div className="wrap">
        <div className="label">
          <span className="tag gold">Wise Two Records · The label under WISE² Management</span>
          <p className="mud">We get it out the mud.</p>
          <p className="lede">Our label makes music two ways: originals from the in-house roster, and music built to order for brands, shows and campaigns. Same studio, same standard, same team.</p>
          <div className="cols">
            <div className="card">
              <span className="tag gold">Originals</span>
              <h4>Releases from the roster</h4>
              <p>Signed artists make records in the WISE² Studio and release them through the live channel, podcasts and streaming platforms.</p>
              <Link href="/join" className="link">Get signed to Wise Two Records →</Link>
            </div>
            <div className="card">
              <span className="tag gold">Client commissions</span>
              <h4>Music made to fit</h4>
              <p>Ads, sonic logos, podcast intros, stream packages and artist work, written for your brand and your audience.</p>
              <Link href="/records#commission" className="btn gold">Commission music <span className="arr">→</span></Link>
            </div>
          </div>
          <div className="mt64">
            <p className="eyebrow" style={{ marginBottom: 20 }}><i />Catalog · every track credits producer, artist and writer</p>
            <Catalog />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Roster() {
  const signed = ROSTER.filter((t) => t.tier === 'signed');
  const dev = ROSTER.filter((t) => t.tier === 'development');
  const tier = (list: typeof ROSTER, empty: string) =>
    list.length ? (
      <div className="slots">{list.map((t) => (<div className="slot" key={t.name}><span><b style={{ color: 'var(--ink)', fontSize: 16 }}>{t.name}</b>{t.role}</span></div>))}</div>
    ) : (
      <div className="slots">{[1, 2, 3].map((i) => (<div className="slot" key={i}><span><b>+</b>{empty}</span></div>))}</div>
    );
  return (
    <section className="sec" id="roster" aria-label="Roster">
      <div className="wrap">
        <SecHead eyebrow="Roster" title={<>Two levels. <em>One house.</em></>} lede="Every artist and host is in-house. You come up through The Hive, prove it in the Studio, and get signed." />
        <div className="tiers">
          <div className="tier">
            <header><div><span className="tag gold">Level 1 · Signed</span><h3 className="mt16">Wise Two Records roster</h3><p className="d">Signed artists, producers and hosts, managed in-house.</p></div></header>
            {tier(signed, 'Roster opening')}
          </div>
          <div className="tier">
            <header><div><span className="tag">Level 2 · In development</span><h3 className="mt16">The Hive</h3><p className="d">Talent in tryouts and development sessions on the way to signing.</p></div></header>
            {tier(dev, 'Signing now')}
          </div>
        </div>
        <div className="mt40"><Link href="/join" className="btn gold">Apply to the roster <span className="arr">→</span></Link></div>
      </div>
    </section>
  );
}

export function Schedule() {
  return (
    <div className="sched">
      {SCHEDULE.length ? (
        SCHEDULE.map((b) => (
          <div className="row" key={b.title + b.when}><span className="when">{b.when}</span><span className="what">{b.title}</span><span className="tag green">{b.channel}</span></div>
        ))
      ) : (
        <>
          <div className="row"><span className="when">Schedule</span><span className="what">Broadcast schedule opening soon<small>Live sessions, premieres and podcast recordings will be listed here.</small></span><span className="tag">Coming soon</span></div>
          <div className="row"><span className="when">Airtime</span><span className="what">Want your brand on air?<small>Sponsorships, overlays and ad-read slots are open for inquiries.</small></span><Link href="/partner" className="link">Partner with us →</Link></div>
        </>
      )}
    </div>
  );
}

export function Shows() {
  return (
    <div className="shows">
      {SHOWS.length
        ? SHOWS.map((s, i) => (
            <Link href={`/podcasts/${s.slug}`} className="show" key={s.slug}><span className="n">Show {String(i + 1).padStart(2, '0')}</span><h4 style={{ color: 'var(--ink)' }}>{s.title}</h4><p>{s.summary}</p><span className="link">Open show →</span></Link>
          ))
        : [1, 2, 3].map((i) => (
            <div className="show" key={i}><span className="n">Show {String(i).padStart(2, '0')}</span><h4>Coming soon</h4><p>A WISE² original, produced in-house and recorded live at The Station.</p><span className="tag" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>In production</span></div>
          ))}
    </div>
  );
}

export function StationSection() {
  return (
    <section className="sec" aria-label="The Station">
      <div className="wrap">
        <SecHead color="var(--green)" eyebrow="The Station · Streams & podcasts" title={<>On air, <em>on schedule.</em></>} lede="The live channel and our podcasts, produced in our own studio. First shows are in production." />
        <Schedule />
        <div className="mt24"><Shows /></div>
        <div className="mt40"><Link href="/podcasts" className="btn">Enter the Station <span className="arr">→</span></Link></div>
      </div>
    </section>
  );
}

export function Steps() {
  return (
    <div className="steps">
      {ARTIST_STEPS.map((s) => (<div key={s.n}><span className="n">{s.n}</span><h4>{s.title}</h4><p>{s.copy}</p></div>))}
    </div>
  );
}

export function Story() {
  return (
    <section className="sec" id="story" aria-label="Origin">
      <div className="wrap story">
        <div>
          <p className="eyebrow" style={{ marginBottom: 24 }}><i />Where we come from</p>
          <p className="big">We get it <em>out the mud.</em></p>
        </div>
        <div className="copy">
          <p><strong>Nobody handed us a studio.</strong> No investors calling plays, no outside operators, no shortcuts. WISE² was built from nothing, by hand, one session at a time.</p>
          <p>That’s why everything stays in-house. We write it, record it, brand it, market it and broadcast it ourselves, so the quality is ours and so is the responsibility.</p>
          <p>It’s also how we sign talent. We don’t care where you started. We care what you do when the red light comes on. <strong>{BRAND.motto}</strong></p>
        </div>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="sec tight" aria-label="Work with us">
      <div className="wrap">
        <div className="band">
          <div>
            <p className="eyebrow" style={{ marginBottom: 18 }}><i />Work with WISE²</p>
            <h2 className="h2">Book it. Sponsor it. <em>Put it on air.</em></h2>
          </div>
          <div className="ctas">
            <Link href="/bookings" className="btn primary">Make a booking <span className="arr">→</span></Link>
            <Link href="/partner" className="btn">Partner with us</Link>
            <Link href="/records#commission" className="btn">Commission music</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
