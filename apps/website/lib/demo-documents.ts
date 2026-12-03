export type DemoCategory =
  | 'Strategy & Plan'
  | 'Legal Drafts'
  | 'Brand & Wedge'
  | 'Finance'
  | 'Texas Partnership'
  | 'App Alignment'
  | 'Merch & Assets';

export type DemoDocument = {
  id: string;
  title: string;
  category: DemoCategory;
  pages: number;
  sizeLabel: string;
  file: string;
  badge?: string;
};

export const DEMO_DOCS_BASE = '/demo-docs';

export const demoDocuments: DemoDocument[] = [
  {
    id: '01',
    title: 'WISE² Executive Business Plan',
    category: 'Strategy & Plan',
    pages: 28,
    sizeLabel: '154 KB',
    file: '01-WISE2-Executive-Business-Plan.pdf',
  },
  {
    id: '02',
    title: 'Alignment Pack Overview',
    category: 'Strategy & Plan',
    pages: 4,
    sizeLabel: '43 KB',
    file: '02-WISE2-Alignment-Pack-Overview.pdf',
  },
  {
    id: '03',
    title: 'North Carolina Operating Agreement',
    category: 'Legal Drafts',
    pages: 10,
    sizeLabel: '83 KB',
    file: '03-WISE2-NC-Operating-Agreement-Draft.pdf',
    badge: 'Working Draft · Attorney Review Required',
  },
  {
    id: '04',
    title: 'Mutual Non-Disclosure Agreement',
    category: 'Legal Drafts',
    pages: 5,
    sizeLabel: '57 KB',
    file: '04-WISE2-Mutual-NDA-Draft.pdf',
    badge: 'Working Draft · Attorney Review Required',
  },
  {
    id: '05',
    title: 'Founder & Contributor IP Assignment',
    category: 'Legal Drafts',
    pages: 6,
    sizeLabel: '59 KB',
    file: '05-WISE2-Founder-and-Contributor-IP-Assignment-Draft.pdf',
    badge: 'Working Draft · Attorney Review Required',
  },
  {
    id: '06',
    title: 'Client MSA, SOW & DPA Pack',
    category: 'Legal Drafts',
    pages: 12,
    sizeLabel: '95 KB',
    file: '06-WISE2-Client-MSA-SOW-DPA-Pack.pdf',
    badge: 'Working Draft · Attorney Review Required',
  },
  {
    id: '07',
    title: 'Entity & Governance Checklist',
    category: 'Strategy & Plan',
    pages: 4,
    sizeLabel: '52 KB',
    file: '07-WISE2-Entity-Governance-Checklist.pdf',
  },
  {
    id: '08',
    title: '12-Month Wedge & Brand Copy',
    category: 'Brand & Wedge',
    pages: 13,
    sizeLabel: '96 KB',
    file: '08-WISE2-12-Month-Wedge-and-Brand-Copy.pdf',
  },
  {
    id: '09',
    title: 'Financial Close SOP & 24-Month Forecast',
    category: 'Finance',
    pages: 9,
    sizeLabel: '76 KB',
    file: '09-WISE2-Financial-Close-and-24M-Forecast.pdf',
    badge: 'Example Inputs',
  },
  {
    id: '10',
    title: 'Texas Partnership & Referral Term Sheet',
    category: 'Texas Partnership',
    pages: 6,
    sizeLabel: '68 KB',
    file: '10-WISE2-Texas-Partnership-Term-Sheet-Draft.pdf',
    badge: 'Working Draft · Attorney Review Required',
  },
  {
    id: '11',
    title: 'Live App Alignment Specification',
    category: 'App Alignment',
    pages: 10,
    sizeLabel: '87 KB',
    file: '11-WISE2-Live-App-Alignment-Spec.pdf',
  },
  {
    id: '12',
    title: 'Branded Asset & Merch Catalog',
    category: 'Merch & Assets',
    pages: 18,
    sizeLabel: '2.0 MB',
    file: '12-WISE2-Branded-Asset-and-Merch-Catalog.pdf',
  },
];

export const categoryOrder: DemoCategory[] = [
  'Strategy & Plan',
  'Legal Drafts',
  'Brand & Wedge',
  'Finance',
  'Texas Partnership',
  'App Alignment',
  'Merch & Assets',
];

export const demoZip = {
  title: 'Download All (ZIP)',
  file: 'WISE2-All-Business-Documents-PDFs.zip',
  sizeLabel: '2.8 MB',
  count: 12,
};

export function demoDocHref(file: string) {
  return `${DEMO_DOCS_BASE}/${file}`;
}
