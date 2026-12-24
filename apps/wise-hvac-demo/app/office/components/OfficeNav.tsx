'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { webBasePath } from '@/lib/hvac-public';

const NAV = [
  { href: '/office', label: 'Schedule', exact: true },
  { href: '/office/customers', label: 'Customers' },
  { href: '/office/price-items', label: 'Price items' },
  { href: '/office/settings', label: 'Settings' },
];

export function OfficeNav() {
  const pathname = usePathname();
  const base = webBasePath();

  return (
    <nav className="flex flex-wrap gap-2" aria-label="Office navigation">
      {NAV.map((item) => {
        const href = `${base}${item.href}`;
        const active = item.exact
          ? pathname === href || pathname === item.href
          : pathname.startsWith(`${base}${item.href}`) || pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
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