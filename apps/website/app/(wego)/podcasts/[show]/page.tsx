import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SHOWS } from '@/lib/wego/content';
import { getEpisodes } from '@/lib/wego/rss';

/**
 * Show page template. Real shows come from SHOWS in lib/wego/content.ts.
 * "/podcasts/preview" renders the empty template (noindex) for review.
 */
export function generateStaticParams() {
  return [...SHOWS.map((s) => ({ show: s.slug })), { show: 'preview' }];
}

export function generateMetadata({ params }: { params: { show: string } }) {
  const s = SHOWS.find((x) => x.slug === params.show);
  return s ? { title: `${s.title} · Podcast`, description: s.summary } : { title: 'Show preview', robots: { index: false } };
}

export default async function ShowPage({ params }: { params: { show: string } }) {
  const show = SHOWS.find((x) => x.slug === params.show);
  if (!show && params.show !== 'preview') notFound();
  const episodes = show ? await getEpisodes() : [];
  return (
    <>
      <section className="phead" style={{ ['--glow' as string]: 'rgba(69,211,154,.14)' }}>
        <div className="wrap">
          <p className="eyebrow green"><i />The Station · Podcast</p>
          <h1>{show ? show.title : <>Show title <em>coming soon.</em></>}</h1>
          <p className="lede">{show ? show.summary : 'A WISE² original, produced in-house and recorded live at The Station. Host, format and first episodes will be announced here.'}</p>
          <div className="ctas">
            <span className="tag green">{show ? `Hosted by ${show.host}` : 'In production'}</span>
            <Link href="/partner" className="btn">Sponsor this show <span className="arr">→</span></Link>
          </div>
        </div>
      </section>
      <section className="sec" aria-label="Episodes">
        <div className="wrap">
          <p className="eyebrow" style={{ marginBottom: 24 }}><i />Episodes</p>
          {episodes.length
            ? episodes.map((e, i) => (<div className="ep" key={i}><span className="no">{String(episodes.length - i).padStart(2, '0')}</span><span className="t" style={{ color: 'var(--ink)' }}>{e.title}<small>{e.date}</small></span>{e.audio && <a className="link" href={e.audio}>Listen →</a>}</div>))
            : [1, 2].map((n) => (<div className="ep" key={n}><span className="no">{String(n).padStart(2, '0')}</span><span className="t">Episode coming soon<small>Not yet published</small></span><span className="tag">Coming soon</span></div>))}
          <div className="mt40"><Link href="/podcasts" className="link">← All shows</Link></div>
        </div>
      </section>
    </>
  );
}
