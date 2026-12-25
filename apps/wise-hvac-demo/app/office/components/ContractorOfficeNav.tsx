'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { webBasePath } from '@/lib/hvac-public';

/** Working Contractor OS sections only (matches marketing DASH_NAV labels). */
const NAV = [
  { href: '/office', label: 'Dashboard', exact: true },
  { href: '/office/leads', label: 'Leads' },
  { href: '/office/customers', label: 'Customers' },
  { href: '/office/jobs', label: 'Jobs' },
  { href: '/office/dispatch', label: 'Dispatch' },
  { href: '/office/calendar', label: 'Calendar' },
  { href: '/office/estimates', label: 'Estimates' },
  { href: '/office/price-items', label: 'Price book' },
  { href: '/office/quote-templates', label: 'Templates' },
  { href: '/office/invoices', label: 'Invoices' },
  { href: '/office/payments', label: 'Payments' },
  { href: '/office/reports', label: 'Reports' },
  { href: '/office/settings', label: 'Settings' },
] as const;

export function ContractorOfficeNav() {
  const pathname = usePathname();
  const base = webBasePath();

  function isActive(href: string, exact?: boolean) {
    const full = `${base}${href}`;
    if (exact) {
      return pathname === full || pathname === href || pathname === `${href}/dashboard`;
    }
    return pathname.startsWith(`${base}${href}`) || pathname.startsWith(href);
  }

  return (
    <nav
      className="-mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1 sm:max-w-3xl sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0"
      aria-label="Contractor OS navigation"
    >
      {NAV.map((item) => {
        const active = isActive(item.href, 'exact' in item ? item.exact : false);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors sm:px-4 sm:py-2 sm:text-sm ${
              active
                ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/40'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}