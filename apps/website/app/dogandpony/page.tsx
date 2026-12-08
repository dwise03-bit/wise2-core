import VoiceDemo from "./voice-demo"
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'The Dog & Pony Show | WISE²',
  description: 'WISE² investor presentation and launch readiness overview hosted by Daniel and Darrin.',
  robots: { index: false, follow: false },
}

const sections = [
  'Executive summary', 'Business identity and mission', 'Market and customer',
  'Offers and revenue model', 'Brand and positioning', 'Web presence',
  'Sales and lead generation', 'Client onboarding', 'Operations and delivery',
  'AI and automation', 'Finance and reporting', 'Legal and risk',
  'Team and accountability', 'Launch and growth',
]
const gates = [
  'Validate — customer interviews and demand evidence',
  'Form — entity, ownership and banking evidence',
  'Build safely — architecture, security and recovery',
  'Pilot — design partners, signed scopes and metrics',
  'Launch — pricing, billing, privacy and approval',
  'Scale — acquisition, margins, hiring and reporting',
]
const milestones = [
  ['Days 1–30', 'Audit and stabilize', 'Validate ownership, source-of-truth, hosting, routes, access and launch blockers.'],
  ['Days 31–60', 'Connect and prove', 'Complete core workflows, run end-to-end tests and gather client feedback.'],
  ['Days 61–90', 'Launch and measure', 'Release approved experiences, measure conversion and document operations.'],
]
const universes = [
  ['WISE² Core', 'Business operating system'],
  ['Hermes', 'Orchestration and voice workflows'],
  ['Living Hive', 'Visual command and project workflow'],
  ['Sound Labs', 'Creative and audio production'],
  ['WISE² Trading', 'Research and trading operations'],
  ['WISE² Eats', 'Food-business partner operations and ordering concept; implementation pending verification'],
  ['Uncle Tony’s Freeze Dry WISE', 'Distinct branded Eats partner demo; public customer intake not approved'],
  ['Victory Lap', 'WISE² Trading initiative; release pending verification'],
  ['Client Universes', 'Branded websites and client services'],
]

export default function DogAndPonyPage() {
  return <main className="show">
    <nav className="nav"><a href="/" className="logo">WISE²</a><span>THE DOG & PONY SHOW</span><a href="#investor">Investor update ↓</a></nav>
    <header className="hero">
      <p className="eyebrow">WISE² PRESENTS · INVESTOR BRIEFING</p>
      <h1>THE DOG <em>&</em><br/>PONY SHOW<span className="dot">.</span></h1>
      <p className="lede">The vision. The systems. The receipts. A connected look at what WISE² is building and what still needs to ship.</p>
      <div className="actions"><a className="primary" href="#victory-lap">Explore Victory Lap</a><a className="secondary" href="#investor">Investor briefing</a><a className="secondary" href="#roadmap">90-day roadmap</a><a className="secondary" href="#handoff">Meeting handoff &amp; documentation</a></div>
      <div className="host"><span>HOSTED BY</span><strong>Daniel & Darrin</strong><span>WITH THE IMPS CREW + SNOW</span></div>
    </header>
    <section id="victory-lap" className="section shade victory"><p className="eyebrow">2026 / INVESTOR EXPERIENCE</p><h2>Victory Lap.<br/><i>From vision to evidence.</i></h2><p className="intro">Portfolio briefing as of December 2, 2026. Project scope and reported progress are not independently verified operating results.</p><div className="universeGrid">{[
['AI Arsenal','REA, DeepSeek, Hermes and local model orchestration.','Integration and runtime testing pending.'],
['Trading','Apex evaluation research, manual execution and Victory Lap analytics.','No funded account or automated execution claimed.'],
['Infrastructure','Node 01, Surface command stations, Pocket Node and handheld concepts.','Inventory and uptime verification required.'],
['Business OS','CRM, onboarding, workflow automation and enterprise security.','End-to-end acceptance pending.'],
['Client portfolio','Mathis Electric, Safe & Secure Mobile, Blakk Hail and Queen Baby.','Partner approvals and public route checks required.'],
['Entertainment','Eazy’s World, SoundLabs and broadcasting initiatives.','Prototype and production readiness to be assessed separately.'],
['WISE² Eats','Food marketplace concept and Freeze Dry WISE partner demo.','Payments, fulfillment and partner validation pending.'],
['Regional expansion','New York, Atlanta and Houston development pipeline.','Signed agreements and demand evidence required.'],
['Team development','Google AI professional development initiative.','Enrollment and completion evidence to be confirmed.'],
['Investor data room','Ownership, contracts, reconciled financials and release evidence.','Restricted records; access by authorization only.']
].map(([name,scope,status])=><article key={name}><h3>{name}</h3><p>{scope}</p><span className="pending">{status}</span></article>)}</div><div className="actions"><a className="secondary" href="#handoff">Evidence and meeting handoff</a><a className="secondary" href="#roadmap">Execution roadmap</a></div></section>
    <section id="investor" className="section"><p className="eyebrow">01 / INVESTOR BRIEFING</p><h2>Uncle Steve's<br/><i>full picture.</i></h2><p className="intro">Fourteen operational areas. This is the presentation structure, not a claim that every system has passed its release audit.</p>
      <div className="sectionGrid">{sections.map((s,i)=><article key={s}><span>{String(i+1).padStart(2,'0')}</span><h3>{s}</h3><p>Evidence and acceptance status to be confirmed before investor sign-off.</p></article>)}</div>
    </section>
    <section className="section shade"><p className="eyebrow">02 / RELEASE CONTROL</p><h2>Six launch gates.<br/><i>No shortcuts.</i></h2><div className="gateGrid">{gates.map((g,i)=><article key={g}><b>GATE {i+1}</b><h3>{g}</h3><span className="pending">Pending independent verification</span></article>)}</div></section>
    <section id="roadmap" className="section"><p className="eyebrow">03 / EXECUTION</p><h2>90 days.<br/><i>One direction.</i></h2><div className="timeline">{milestones.map(([time,name,description])=><article key={time}><b>{time}</b><div><h3>{name}</h3><p>{description}</p></div></article>)}</div></section>
    <section className="section shade"><p className="eyebrow">04 / CONNECTED UNIVERSES</p><h2>One ecosystem.<br/><i>Many engines.</i></h2><div className="universeGrid">{universes.map(([name,description])=><article key={name}><h3>{name}</h3><p>{description}</p></article>)}</div><p className="note">Architecture and capabilities are presented as project areas. Live integrations require separate verification.</p></section>
    <section id="handoff" className="section"><p className="eyebrow">05 / MEETING COMMAND</p><h2>Handoff.<br/><i>Evidence first.</i></h2><p className="intro">Daniel and Darrin: review the fourteen operational areas, assign owners, capture decisions and confirm evidence before approving launch. Private financial and client records stay in authorized workspaces.</p><div className="universeGrid"><article><h3>Launch checklist</h3><p>Review outstanding gates and evidence.</p><a href="https://github.com/dwise03-bit/wise2-core/issues/232">Open checklist ↗</a></article><article><h3>Hermes and AI Arsenal</h3><p>Model Lab evaluation is tracked; installation and production readiness remain unverified.</p><a href="https://github.com/dwise03-bit/wise2-core/issues/282">Open Model Lab tracker ↗</a></article><article><h3>Amazon Business</h3><p>Purchasing research and integration planned. API authorization and order approvals remain required.</p></article><article><h3>Project documentation</h3><p>Review source-controlled documentation; repository access does not imply deployment.</p><a href="https://github.com/dwise03-bit/wise2-core/tree/main/docs">Open documentation ↗</a></article><article><h3>Darrin’s handoff</h3><p>Capture decisions, owners, deadlines and supporting evidence in the project tracker. Handoff pending receipt.</p><a href="https://github.com/dwise03-bit/wise2-core/issues">Open project tracker ↗</a></article><article><h3>Release evidence</h3><p>Review workflow results and independently test public routes before declaring readiness.</p><a href="https://github.com/dwise03-bit/wise2-core/actions">Open build and release checks ↗</a></article></div></section>
    <section id="uncle-tonys" className="section shade"><p className="eyebrow">06 / WISE² EATS · PARTNER HANDOFF</p><h2>Uncle Tony’s<br/><i>Freeze Dry WISE.</i></h2><p className="intro">Partner demo received for review. The application demonstrates customer requests, private-link status and an illustrative operations workspace. No verified restaurant listings, live checkout or fulfillment are represented.</p><div className="universeGrid"><article><h3>Customer experience</h3><p>Owner-selected owl, walnut design and candle effects. Private media excluded from public presentation.</p></article><article><h3>Operations</h3><p>Local SQLite demo and fictional review workflows. Production authentication, durable storage and approval controls pending.</p></article><article><h3>Partner review</h3><p>Protected preview only. Build and independent deployment verification pending.</p><a href="https://github.com/dwise03-bit/wise2-core/blob/main/docs/UNCLE_TONYS_WISE2_DOGANDPONY_INTEGRATION.md">Integration plan ↗</a></article></div></section>
    <section id="wise-island" className="section shade"><p className="eyebrow">07 / FEATURED BUSINESS DEMO</p><h2>WISE Island<br/><i>Exterior Restoration.</i></h2><p className="intro">Darrin’s commercial restoration showcase connects customer quoting, field authorization and subcontractor dispatch. Public demo routes respond successfully; operational workflows and backend integration remain unverified.</p><div className="universeGrid"><article><h3>Customer experience</h3><p>Before-and-after gallery and interactive quote calculator.</p><a href="https://wisevillain86.github.io/wise-island-restoration/">Open showcase ↗</a></article><article><h3>Commercial marketing</h3><p>Printable rate card and QR flyer.</p><a href="https://wisevillain86.github.io/wise-island-restoration/flyer.html">View flyer ↗</a></article><article><h3>Field operations</h3><p>Mobile authorization and subcontractor dispatch prototypes. Production access controls and backend validation pending.</p></article></div></section>
    <section id="pocket-voice" className="section shade"><p className="eyebrow">08 / POCKET NODE · VOICE IQ</p><h2>Meet Hermes.</h2><VoiceDemo /></section><footer><strong>WISE²</strong><span>THE DOG & PONY SHOW · DANIEL & DARRIN</span><a href="/">wise2.net</a></footer>
    <style>{`
      .show{background:#05080e;color:#edf5ff;font-family:Arial,Helvetica,sans-serif;overflow:hidden}
      .show *{box-sizing:border-box}.show a{color:inherit;text-decoration:none}
      .nav{height:76px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 clamp(20px,5vw,90px);border-bottom:1px solid #29445c;font-size:11px;letter-spacing:.15em}.logo{font-weight:900;font-size:24px;letter-spacing:-.08em}
      .hero{min-height:calc(100svh - 76px);padding:clamp(80px,12vw,160px) clamp(20px,7vw,110px) 55px;position:relative;background:radial-gradient(ellipse at 85% 25%,#10486b 0%,transparent 40%),radial-gradient(ellipse at 10% 85%,#15294a 0%,transparent 42%),#05080e}
      .eyebrow{font-size:11px;font-weight:800;letter-spacing:.24em;color:#6ed7ff;margin:0 0 26px}.hero h1{font-size:clamp(65px,12.7vw,220px);line-height:.81;letter-spacing:-.095em;margin:0;font-weight:950}.hero h1 em,.section h2 i{color:#72d8ff;font-style:normal}.dot{color:#72d8ff}.lede{max-width:660px;font-size:clamp(17px,2vw,23px);line-height:1.55;color:#b9c9da;margin:40px 0}.actions{display:flex;flex-wrap:wrap;gap:14px}.actions a{padding:16px 22px;border-radius:3px;font-size:12px;font-weight:800;letter-spacing:.06em}.primary{background:#78d9ff;color:#06111c!important}.secondary{border:1px solid #6385a3}.host{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:80px;border-top:1px solid #38546b;padding-top:22px}.host span{color:#88a8c0;font-size:10px;letter-spacing:.16em}.host strong{font-size:17px}
      .section{padding:110px clamp(20px,7vw,110px)}.section h2{font-size:clamp(48px,8vw,110px);line-height:.95;letter-spacing:-.075em;margin:0 0 35px}.intro,.note{max-width:740px;color:#a9bfd1;line-height:1.65}.sectionGrid,.gateGrid,.universeGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:#263e52;border:1px solid #263e52;margin-top:60px}.sectionGrid article,.gateGrid article,.universeGrid article{padding:28px;background:#08121f;min-height:155px}.sectionGrid span,.gateGrid b{font-size:11px;color:#6ed7ff;letter-spacing:.14em}.section h3{font-size:clamp(18px,2vw,26px);margin:18px 0 12px}.section article p{color:#9eb5c9;line-height:1.55;font-size:14px}.shade{background:#0b1422}.pending{display:inline-block;color:#d6c18d;font-size:12px;margin-top:14px}.timeline{border-top:1px solid #29445c;margin-top:60px}.timeline article{display:grid;grid-template-columns:190px 1fr;gap:30px;border-bottom:1px solid #29445c;padding:30px 0}.timeline b{color:#6ed7ff}.timeline h3{margin:0}.universeGrid{grid-template-columns:repeat(3,minmax(0,1fr))}footer{padding:35px clamp(20px,7vw,110px);display:flex;gap:20px;justify-content:space-between;align-items:center;flex-wrap:wrap;font-size:11px;letter-spacing:.1em;color:#8fa9be}footer strong{color:#fff;font-size:25px}
      .victory{background:radial-gradient(ellipse at top right,#45340f,transparent 65%),#10100e}.victory h2 i,.victory .eyebrow{color:#e8c66d}.victory .universeGrid{background:#66532d;border-color:#66532d}.victory .universeGrid article{background:#171610}.victory .actions{margin-top:32px}@media(max-width:700px){.nav{font-size:9px}.nav span{display:none}.hero{min-height:700px}.section{padding-top:80px;padding-bottom:80px}.sectionGrid,.gateGrid,.universeGrid{grid-template-columns:1fr}.timeline article{grid-template-columns:1fr;gap:4px}.host{margin-top:60px}}
      @media(prefers-reduced-motion:no-preference){.actions a{transition:transform .2s,background .2s}.actions a:hover{transform:translateY(-3px)}}
    `}</style>
  </main>
}
