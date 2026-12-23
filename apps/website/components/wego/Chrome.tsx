import Link from 'next/link';
import { BRAND } from '@/lib/wego/content';

const NAV = [
  { href: '/podcasts', label: 'The Station' },
  { href: '/join', label: 'The Hive' },
  { href: '/records', label: 'Wise Two Records' },
  { href: '/management', label: 'Services' },
  { href: '/talent', label: 'Roster' },
  { href: '/partner', label: 'Partner' },
];

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="WISE² Management home">
      <b>WISE<sup>2</sup></b>
      <span>Management</span>
    </Link>
  );
}

export function SiteNav() {
  return (
    <header className="nav">
      <a className="skip" href="#main">Skip to content</a>
      <div className="wrap">
        <Logo />
        <nav aria-label="Primary">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href}>{n.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="right">
          <Link href="/podcasts#live" className="onair" aria-label="Live channel status: off air">
            <span className="dot" aria-hidden="true" />
            <strong>{BRAND.motto}</strong>
          </Link>
          <Link href="/records#access" className="btn primary small">Start creating</Link>
          <details className="mnav menu">
            <summary className="btn small" aria-label="Open menu">Menu</summary>
            <div className="mpanel">
              {NAV.map((n) => (<Link key={n.href} href={n.href}>{n.label}</Link>))}
              <Link href="/bookings">Bookings</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="foot">
      <div className="wrap">
        <p className="motto">We go <em>live.</em></p>
        <p className="sub">{BRAND.ethos}</p>
        <div className="grid">
          <div>
            <Logo />
            <p className="mt16" style={{ color: 'var(--muted)', fontSize: 14, maxWidth: '36ch' }}>
              An in-house management company, studio and label. {BRAND.tagline}
            </p>
            <p className="mt16" style={{ fontSize: 14 }}>
              <a className="link" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
            </p>
          </div>
          <div>
            <h6>Watch &amp; listen</h6>
            <ul>
              <li><Link href="/podcasts#live">Live channel</Link></li>
              <li><Link href="/podcasts">Podcasts</Link></li>
              <li><Link href="/podcasts#archive">Episode archive</Link></li>
            </ul>
          </div>
          <div>
            <h6>Create</h6>
            <ul>
              <li><Link href="/records">Wise Two Records</Link></li>
              <li><Link href="/records#studio">WISE² Studio</Link></li>
              <li><Link href="/join">Apply to the roster</Link></li>
              <li><Link href="/talent">Roster</Link></li>
            </ul>
          </div>
          <div>
            <h6>Work with us</h6>
            <ul>
              <li><Link href="/management">Services</Link></li>
              <li><Link href="/bookings">Bookings</Link></li>
              <li><Link href="/partner">Partner with us</Link></li>
              <li><Link href="/records#commission">Commission music</Link></li>
            </ul>
          </div>
        </div>
        <div className="legal">
          <span>© {year} WISE² Management · {BRAND.label} · Wise Two Legal</span>
          <span>
            <Link href="/terms">Terms (draft, pending Wise Two Legal review)</Link>
            {' · '}
            <Link href="/privacy">Privacy (draft, pending Wise Two Legal review)</Link>
            {' · '}
            <a href="/THIRD_PARTY_NOTICES.md">Third-party notices</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
