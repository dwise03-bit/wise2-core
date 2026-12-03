/**
 * WISE² unified Rate Card — single source of truth for public pricing copy.
 * PROPOSED pricing from the WISE² Pricing Audit & Rate Card (Doc 01); amounts are
 * list prices in USD, exclusive of taxes and third-party costs. Nothing here is an
 * offer until a signed MSA and SOW exist. Update here, not page by page.
 */

export interface RateCardItem {
  id: string;
  name: string;
  /** Display price, e.g. "$497", "from $7,500", "$397/mo". */
  price: string;
  /** Short unit / scope label, e.g. "60 minutes". */
  scope: string;
  description: string;
  includes: string[];
}

export const ONE_TIME_ENGAGEMENTS: RateCardItem[] = [
  {
    id: 'audit',
    name: 'AI Business Audit',
    price: '$497',
    scope: '60 minutes',
    description: 'A 60-minute working session that produces a written readiness report and a 90-day plan.',
    includes: ['Written AI readiness report', 'Prioritized 90-day plan', 'Credited toward a Launch Build booked within 30 days'],
  },
  {
    id: 'live-build',
    name: 'Live Build Session',
    price: '$795',
    scope: '60 minutes',
    description: 'A 60-minute working session on one pre-scoped item.',
    includes: ['One scoped item built with you', 'Next-steps notes'],
  },
  {
    id: 'implementation-day',
    name: 'Implementation Day',
    price: '$1,750',
    scope: 'Up to 6 hours',
    description: 'Up to 6 hours of build time against a pre-agreed list.',
    includes: ['Pre-agreed task list', 'Handover notes'],
  },
  {
    id: 'pilot',
    name: 'Pilot Sprint',
    price: '$2,450',
    scope: '30 days · prepaid',
    description: 'A 30-day pilot of one workflow. 100% prepaid.',
    includes: ['One workflow', 'Weekly check-ins', 'Written pilot summary'],
  },
  {
    id: 'launch',
    name: 'Launch Build',
    price: 'from $7,500',
    scope: 'Scoped by SOW',
    description: 'One core workflow built to a written statement of work.',
    includes: ['Staging sign-off before launch', '14-day bug-fix warranty'],
  },
  {
    id: 'grow',
    name: 'Grow Build',
    price: 'from $12,500',
    scope: 'Scoped by SOW',
    description: 'A multi-workflow build with named integrations.',
    includes: ['Named integrations listed in the SOW', 'Staging sign-off before launch'],
  },
  {
    id: 'custom',
    name: 'Custom Systems',
    price: 'from $20,000',
    scope: 'Quoted by SOW',
    description: 'Larger or custom systems, quoted individually.',
    includes: ['Written quote and SOW', 'Milestone billing'],
  },
];

export const RETAINERS: RateCardItem[] = [
  {
    id: 'essentials',
    name: 'Essentials',
    price: '$397/mo',
    scope: '2 hours / month',
    description: 'Light-touch managed AI & operations support.',
    includes: ['2 included hours per month', 'Response-time targets (not guarantees)'],
  },
  {
    id: 'operate',
    name: 'Operate',
    price: '$897/mo',
    scope: '6 hours / month',
    description: 'Ongoing optimization and new automations.',
    includes: ['6 included hours per month', 'Response-time targets (not guarantees)'],
  },
  {
    id: 'scale',
    name: 'Scale',
    price: '$1,997/mo',
    scope: '14 hours / month',
    description: 'Higher-volume managed AI & operations work.',
    includes: ['14 included hours per month', 'Response-time targets (not guarantees)'],
  },
];

export const RETAINER_TERMS = [
  'Additional hours: $175/hour (30-minute increments).',
  'Rush work (under 5 business days, nights, weekends): $260/hour.',
  'Unused hours: up to 25% of the monthly allotment may roll over for one month only.',
  'Third-party usage (AI tokens, cloud/GPU, messaging, domains, ad spend) is billed to your own accounts where possible, or at cost + 20%, with an alert at 80% of the agreed cap and a pause at 100%.',
  'Retainers renew monthly and require 30 days\u2019 written notice to cancel.',
];

export const PAYMENT_NOTE = [
  'Pricing is provided by WISE2 LLC, a North Carolina limited liability company. Prices are proposed list rates in USD, exclude taxes and third-party costs, and are not an offer until a signed Master Services Agreement and Statement of Work exist.',
  'Payment: 50% non-refundable deposit on signing; engagements under $2,500 (audits, sessions, pilots) are paid 100% in advance. Invoices are Net-7.',
  'No guarantees: WISE2 LLC does not guarantee revenue, leads, rankings, savings, ROI, uptime percentages, or trading results. AI output must be reviewed by you.',
];
