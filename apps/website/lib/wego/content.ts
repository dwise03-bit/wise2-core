/**
 * WISE² Management — public site content.
 *
 * Launch rule: nothing fake on the public site. Anything without real data
 * (roster, releases, shows, schedule) renders an honest "coming soon" /
 * "signing now" state. Replace the empty arrays with real entries as they land.
 */

export const BRAND = {
  company: 'WISE² Management',
  label: 'Wise Two Records',
  motto: 'We go live.',
  ethos: 'We get it out the mud.',
  tagline: 'Two minds. One vision.',
  descriptor: 'Intelligent Tools for Real-World Businesses',
  email: 'hello@wise2.net',
} as const;

export type ServiceLine = {
  id: string;
  n: string;
  title: string;
  line: string;
  points: string[];
  cta: { label: string; href: string };
};

export const SERVICE_LINES: ServiceLine[] = [
  {
    id: 'talent-management',
    n: '01',
    title: 'Talent Management',
    line: 'In-house roster development, from first session to signed career.',
    points: ['Artist and host development', 'Career planning and release strategy', 'Scheduling across studio, streams and podcasts'],
    cta: { label: 'Apply to the roster', href: '/join' },
  },
  {
    id: 'bookings',
    n: '02',
    title: 'Bookings',
    line: 'Book roster talent, studio time, live broadcasts and podcast recordings.',
    points: ['Talent appearances and features', 'Studio and broadcast sessions', 'One inquiry, one point of contact'],
    cta: { label: 'Make a booking', href: '/bookings' },
  },
  {
    id: 'brand-deals',
    n: '03',
    title: 'Brand Deals & Sponsorships',
    line: 'Put your brand inside the shows, streams and releases we produce.',
    points: ['Show and stream sponsorships', 'Overlay and ad-read slots', 'Branded collaborations with the roster'],
    cta: { label: 'Partner with us', href: '/partner' },
  },
  {
    id: 'advertising',
    n: '04',
    title: 'Advertising & Media Buying',
    line: 'Ads made in-house and placed where your audience already is.',
    points: ['Ad creative: video, audio, static', 'Media planning and buying', 'Placement across our own channels'],
    cta: { label: 'Start a campaign', href: '/partner#start' },
  },
  {
    id: 'marketing',
    n: '05',
    title: 'Marketing Campaigns',
    line: 'Launches and campaigns planned, produced and run end to end.',
    points: ['Campaign strategy and calendar', 'Content built for each channel', 'Reporting you can read'],
    cta: { label: 'Start a campaign', href: '/partner#start' },
  },
  {
    id: 'media-production',
    n: '06',
    title: 'Media Production & Distribution',
    line: 'Shot, cut, mixed and shipped from our own studio.',
    points: ['Video, audio and live production', 'Podcast and stream packages', 'Distribution across our channels'],
    cta: { label: 'Book production', href: '/bookings' },
  },
  {
    id: 'branding',
    n: '07',
    title: 'Branding',
    line: 'One brand system, from company identity to an artist’s personal brand.',
    points: ['Identity, voice and visual systems', 'Artist and show identities', 'Brand kits ready for ads and media'],
    cta: { label: 'Build your brand', href: '/partner#start' },
  },
  {
    id: 'music-production',
    n: '08',
    title: 'Music Production',
    line: 'Music made to fit your brand, your audience and your moment.',
    points: ['Custom tracks, jingles and sonic logos', 'Podcast intros and stream packages', 'Produced by Wise Two Records'],
    cta: { label: 'Commission music', href: '/records#commission' },
  },
];

/** Live channel plumbing. Set these on the server to switch the player on. */
export const LIVE = {
  // e.g. an Owncast embed URL: https://live.wise2.net/embed/video
  embedUrl: process.env.NEXT_PUBLIC_WISE2_LIVE_EMBED_URL || '',
  // e.g. Owncast status endpoint: https://live.wise2.net/api/status  ({ online: boolean })
  statusUrl: process.env.NEXT_PUBLIC_WISE2_LIVE_STATUS_URL || '',
};

/** Podcast plumbing. Point at a self-hosted Castopod RSS feed. */
export const PODCAST_RSS_URL = process.env.WISE2_PODCAST_RSS_URL || '';

export type Broadcast = { title: string; when: string; channel: 'Stream' | 'Podcast' };
/** Real scheduled broadcasts only. Empty = "Schedule opening soon". */
export const SCHEDULE: Broadcast[] = [];

export type Show = { slug: string; title: string; host: string; summary: string };
/** Real shows only. Empty = show slots render as "Coming soon". */
export const SHOWS: Show[] = [];

export type Credit = { role: 'Producer' | 'Artist' | 'Writer' | 'Engineer'; name: string };
export type Release = { title: string; type: 'Original' | 'Commission'; date: string; credits: Credit[]; href?: string };
/** Real releases only. Empty = catalog renders "Catalog opening". */
export const RELEASES: Release[] = [];

export type Talent = { name: string; role: string; tier: 'signed' | 'development' };
/** Real roster only. Empty = "Roster opening" / "Signing now". */
export const ROSTER: Talent[] = [];

export const ARTIST_STEPS = [
  { n: '01', title: 'Apply', copy: 'Send your name, role, links and sound. Every application gets read.' },
  { n: '02', title: 'Studio tryout', copy: 'Shortlisted artists get a WISE² Studio session with the in-house team.' },
  { n: '03', title: 'Get signed', copy: 'Make the cut and you join the in-house roster under Wise Two Records.' },
  { n: '04', title: 'Create & release', copy: 'Make originals and client work, then release through the studio, streams and podcasts.' },
  { n: '05', title: 'Credited & paid', copy: 'Credits and splits are captured from the session. Revenue share: TBD.' },
];
