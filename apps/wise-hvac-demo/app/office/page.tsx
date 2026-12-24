import Link from 'next/link';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { formatDateTimeInTimeZone, formatMoney } from '@/lib/office-format';

export const dynamic = 'force-dynamic';

type DashboardStats = {
  leadsNew: number;
  jobsScheduled: number;
  jobsInProgress: number;
  openEstimatesCount: number;
  openEstimatesUpToCents: number;
  cashCollectedMonthCents: number;
  openInvoicesCents: number;
  companyTimeZone?: string;
  computedAt?: string;
};

const KPI_CARDS: {
  key: keyof DashboardStats;
  label: string;
  href: string;
  format: 'money' | 'count';
}[] = [
  { key: 'leadsNew', label: 'New leads', href: '/office/leads', format: 'count' },
  { key: 'jobsScheduled', label: 'Jobs scheduled', href: '/office/jobs', format: 'count' },
  { key: 'jobsInProgress', label: 'Jobs in progress', href: '/office/jobs', format: 'count' },
  { key: 'openEstimatesCount', label: 'Open estimates', href: '/office/estimates', format: 'count' },
  {
    key: 'openEstimatesUpToCents',
    label: 'Open estimates, up to',
    href: '/office/estimates',
    format: 'money',
  },
  {
    key: 'cashCollectedMonthCents',
    label: 'Cash collected (MTD)',
    href: '/office/payments',
    format: 'money',
  },
  {
    key: 'openInvoicesCents',
    label: 'Open invoice balance (sent, unpaid)',
    href: '/office/invoices',
    format: 'money',
  },
];

export default async function OfficeDashboardPage() {
  let stats: DashboardStats | null = null;
  let loadError: string | null = null;

  try {
    stats = await suiteJsonServer<DashboardStats>('dashboard');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load dashboard.';
  }

  const zeros: DashboardStats = {
    leadsNew: 0,
    jobsScheduled: 0,
    jobsInProgress: 0,
    openEstimatesCount: 0,
    openEstimatesUpToCents: 0,
    cashCollectedMonthCents: 0,
    openInvoicesCents: 0,
  };

  const data = stats ?? zeros;
  const timeZone = stats?.companyTimeZone ?? 'America/New_York';

  function displayValue(key: keyof DashboardStats, format: 'money' | 'count') {
    const raw = data[key];
    if (typeof raw !== 'number') return format === 'money' ? formatMoney(0) : '0';
    return format === 'money' ? formatMoney(raw) : String(raw);
  }

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Dashboard</h2>
          <p className="text-sm text-slate-400">Live KPIs from your company workspace.</p>
        </div>
        {stats?.computedAt ? (
          <p className="text-xs text-slate-500">
            Updated {formatDateTimeInTimeZone(stats.computedAt, timeZone)}
          </p>
        ) : null}
      </div>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {KPI_CARDS.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            className="wise-panel block p-5 transition hover:ring-1 hover:ring-cyan-400/25"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {displayValue(card.key, card.format)}
            </p>
            <p className="mt-2 text-xs text-slate-500">No period comparison — totals only.</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/office/dispatch" className="wise-panel p-5 hover:ring-1 hover:ring-cyan-400/25">
          <p className="font-medium text-white">Dispatch board</p>
          <p className="mt-1 text-sm text-slate-400">Schedule and create work orders.</p>
        </Link>
        <Link href="/office/leads" className="wise-panel p-5 hover:ring-1 hover:ring-cyan-400/25">
          <p className="font-medium text-white">Leads inbox</p>
          <p className="mt-1 text-sm text-slate-400">Convert new leads into customers and jobs.</p>
        </Link>
      </div>
    </div>
  );
}