import { LeadForm } from '@/components/wego/LeadForm';
import { SecHead } from '@/components/wego/Sections';
import { CAMPAIGN_FIELDS } from '@/lib/wego/forms';

export const metadata = { title: 'Partner with us', description: 'Sponsorships, overlay and ad-read slots, roster collaborations, advertising, marketing campaigns and branding with WISE² Management.' };

const PACKAGES = [
  { k: 'Sponsorship', t: 'Show & stream', items: ['Presenting sponsor of a show or live series', 'Opening and closing mentions', 'Logo on stream overlays and show art'] },
  { k: 'Placement', t: 'Overlay & ad-read', items: ['Host-read ad slots in podcasts', 'Lower-third and overlay placements on stream', 'Produced in-house from your brief'] },
  { k: 'Collaboration', t: 'Roster collabs', items: ['Branded content with roster talent', 'Custom music from Wise Two Records', 'Campaign built across all our channels'] },
];

export default function PartnerPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow gold"><i />Brand deals &amp; sponsorships</p>
          <h1>Put your brand <em className="gold">on air.</em></h1>
          <p className="lede">Sponsor the shows and streams we produce, run ads inside them, or build a full campaign with our team. You’re the customer. We make it, run it and report on it.</p>
          <div className="ctas"><a href="#start" className="btn gold">Start a campaign <span className="arr">→</span></a><a href="#packages" className="btn">See packages</a></div>
        </div>
      </section>
      <section className="sec" id="packages" aria-label="Packages">
        <div className="wrap">
          <SecHead eyebrow="Packages" title={<>Three ways <em>in.</em></>} lede="Every package is scoped to your goals. Pricing is quoted per campaign once the first shows and audience numbers are live." />
          <div className="pk">
            {PACKAGES.map((p) => (
              <div className="card" key={p.t}>
                <span className="tag gold">{p.k}</span>
                <h4 className="mt16">{p.t}</h4>
                <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
                <p className="price">Pricing: quoted per campaign</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec" id="start" aria-label="Start a campaign">
        <div className="wrap formwrap">
          <aside>
            <p className="eyebrow gold" style={{ marginBottom: 20 }}><i />Start a campaign</p>
            <h2 className="h2">Tell us the <em>goal.</em></h2>
            <p className="mt24">Advertising, media buying, marketing, production, branding or sponsorship. One brief, one team.</p>
            <p className="note">We reply with a plan and a quote. Nothing is billed until you approve.</p>
          </aside>
          <LeadForm kind="campaign" fields={CAMPAIGN_FIELDS} submit="Start a campaign" subject="Campaign / partnership inquiry" />
        </div>
      </section>
    </>
  );
}
