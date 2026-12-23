import type { Metadata } from 'next';
import { Instrument_Serif, Inter_Tight } from 'next/font/google';
import './wego.css';
import { SiteFooter, SiteNav } from '@/components/wego/Chrome';

export const metadata: Metadata = {
  title: { default: 'WISE² Management | We go live.', template: '%s | WISE² Management' },
  description: 'WISE² Management is an in-house management company, studio and label (Wise Two Records): talent, bookings, brand deals, advertising, marketing, media production, branding and music production. We go live.',
  openGraph: {
    type: 'website',
    siteName: 'WISE² Management',
    title: 'WISE² Management | We go live.',
    description: 'Talent to airtime, under one roof. Live studio, streams, podcasts and Wise Two Records.',
    images: [{ url: '/stills/wise2-studio-floor.webp', width: 960, height: 540, alt: 'The WISE² studio floor at night' }],
  },
  twitter: { card: 'summary_large_image', title: 'WISE² Management | We go live.', images: ['/stills/wise2-studio-floor.webp'] },
};

// SIL Open Font License 1.1. next/font downloads at build time and serves the files from wise2.net (no Google requests at runtime).
const sans = Inter_Tight({ subsets: ['latin'], variable: '--w2-sans', display: 'swap' });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--w2-serif', display: 'swap' });

const ORG_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'WISE² Management',
  alternateName: 'WISE2',
  url: 'https://wise2.net',
  email: 'hello@wise2.net',
  slogan: 'We go live.',
  subOrganization: { '@type': 'Organization', name: 'Wise Two Records' },
};

export default function WeGoLiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`w2 ${sans.variable} ${serif.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSONLD) }} />
      <SiteNav />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
