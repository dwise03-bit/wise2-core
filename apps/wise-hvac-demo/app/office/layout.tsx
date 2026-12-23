import Link from 'next/link';
import { OfficeNav } from './components/OfficeNav';

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wise-bg-pointer min-h-screen">
      <header className="border-b border-white/10 bg-black/30 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/90">
              WISE² HVAC Suite
            </p>
            <h1 className="text-xl font-semibold text-white">Office (DEMO)</h1>
            <p className="mt-1 text-sm text-slate-400">
              Fictional dispatch workspace — data from suite API only.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <OfficeNav />
            <Link href="/field-tech" className="text-sm text-cyan-200/80 hover:text-cyan-100">
              Field tech app →
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}