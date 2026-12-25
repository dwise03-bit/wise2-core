import Link from 'next/link';
import { getWise2User } from '@/lib/session';
import { SignOutControl } from '@/components/SignOutControl';
import { ContractorOfficeNav } from './components/ContractorOfficeNav';

export const dynamic = 'force-dynamic';

export default async function OfficeLayout({ children }: { children: React.ReactNode }) {
  const user = await getWise2User();

  return (
    <div className="wise-bg-pointer min-h-screen">
      <header className="border-b border-white/10 bg-black/30 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/90">
                  WISE² Contractor OS
                </p>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-200 ring-1 ring-emerald-400/30">
                  HVAC
                </span>
              </div>
              <h1 className="mt-1 text-xl font-semibold text-white">Office</h1>
              <p className="mt-1 text-sm text-slate-400">
                Dispatch, customers, quotes, and billing for your shop.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <ContractorOfficeNav />
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/field-tech" className="text-sm text-cyan-200/80 hover:text-cyan-100">
                  Field tech app →
                </Link>
                <SignOutControl user={user} />
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
