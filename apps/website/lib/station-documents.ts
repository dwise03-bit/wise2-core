// The Station document registry.
// Each entry is published only when `href` is set. Leave `href: null` until Daniel
// approves publishing a file (public vs. authenticated). Never link files that contain
// EIN, SOSID, or home-address data; use the redacted placeholders from the alignment pack.
export type StationDocument = {
  id: string;
  title: string;
  category: 'Business' | 'Legal drafts' | 'Operations' | 'Brand';
  note?: string;
  href: string | null;
};

export const stationDocuments: StationDocument[] = [
  { id: '01', title: 'WISE² Executive Business Plan', category: 'Business', href: null },
  { id: '02', title: 'Alignment Pack Overview', category: 'Business', href: null },
  { id: '03', title: 'NC Operating Agreement (working draft)', category: 'Legal drafts', note: 'Requires attorney review before execution.', href: null },
  { id: '04', title: 'Mutual NDA (working draft)', category: 'Legal drafts', note: 'Requires attorney review before execution.', href: null },
  { id: '05', title: 'Founder & Contributor IP Assignment (working draft)', category: 'Legal drafts', note: 'Requires attorney review before execution.', href: null },
  { id: '06', title: 'Client MSA / SOW / DPA Pack (working draft)', category: 'Legal drafts', note: 'Requires attorney review before execution.', href: null },
  { id: '07', title: 'Entity Governance Checklist', category: 'Operations', href: null },
  { id: '08', title: '12-Month Wedge & Brand Copy', category: 'Business', href: null },
  { id: '09', title: 'Financial Close SOP & 24-Month Forecast', category: 'Operations', href: null },
  { id: '10', title: 'Texas Partnership Term Sheet (working draft)', category: 'Legal drafts', note: 'Requires attorney review before execution.', href: null },
  { id: '11', title: 'Live App Alignment Spec', category: 'Operations', href: null },
  { id: '12', title: 'Branded Asset & Merch Catalog', category: 'Brand', href: null },
];
