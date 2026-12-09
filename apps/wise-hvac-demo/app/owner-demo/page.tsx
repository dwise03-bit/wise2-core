import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarCheck2,
  ClipboardCheck,
  Gauge,
  LockKeyhole,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';

const pipeline = [
  ['New lead', '6', 'Capture and qualify'],
  ['Discovery', '3', 'Confirm workflow and need'],
  ['Pilot proposed', '2', 'Scope and acceptance gates'],
  ['Active pilot', '1', 'Measure against baseline'],
];

const gates: Array<[string, string, LucideIcon]> = [
  ['Mutual NDA', 'Required before confidential exchange', LockKeyhole],
  ['Need confirmed', 'Customer validates the discovery summary', ClipboardCheck],
  ['Pilot approved', 'Scope, baseline, and acceptance criteria signed', BadgeCheck],
  ['Delivery verified', 'Independent test evidence and customer acceptance', ShieldCheck],
];

const techBoard = [
  ['Jordan M.', 'Diagnostic workflow', 'In progress'],
  ['Alex R.', 'Customer evidence report', 'Review'],
  ['Morgan T.', 'Preventive maintenance', 'Ready'],
  ['Taylor S.', 'New-tech guided call', 'Training'],
];

const cards = [
  { label: 'Open opportunities', value: '12', note: 'Simulated demo pipeline', icon: BriefcaseBusiness },
  { label: 'Jobs today', value: '8', note: 'Capacity and dispatch view', icon: CalendarCheck2 },
  { label: 'Techs active', value: '4', note: 'Training and workflow status', icon: Users },
  { label: 'Evidence packages', value: '6', note: 'Readings, photos, and approvals', icon: Gauge },
];

export default function OwnerDemoPage() {
  return (
    <main className="min-h-screen bg-[#03070c] text-white">
      <div className="border-b border-cyan-400/20 bg-[#06111b]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div>
            <p className="text-xl font-black tracking-tight">WISE² HVAC</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">
              Owner Command Center · Powered by Revenue OS
            </p>
          </div>
          <div className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
            Simulated demo data
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="grid gap-7 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.26em] text-cyan-300">First commercial play</p>
            <h1 className="mt-4 max-w-4xl text-4xl font-black leading-[.95] sm:text-6xl">
              One HVAC workflow.
              <span className="block text-cyan-300">Every revenue and proof gate visible.</span>
            </h1>
            <p className="mt-6 max-w-3xl text-base leading-8 text-slate-300">
              This owner demonstration connects customer discovery, technician workflow, diagnostic evidence,
              pilot approval, delivery verification, and recurring service without presenting simulated figures
              as real WISE² performance.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/field-tech" className="flex min-h-14 items-center justify-center gap-2 bg-cyan-300 px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#041018]">
              Open Field Tech <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/" className="flex min-h-14 items-center justify-center border border-white/15 bg-white/5 px-5 py-3 text-sm font-black uppercase tracking-[0.12em]">
              HVAC Brand Site
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, note, icon: Icon }) => (
            <article key={label} className="border border-white/10 bg-[#08111a] p-5">
              <Icon className="h-5 w-5 text-cyan-300" />
              <p className="mt-6 text-3xl font-black">{value}</p>
              <p className="mt-1 text-sm font-bold">{label}</p>
              <p className="mt-2 text-xs text-slate-500">{note}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_.95fr]">
          <section className="border border-white/10 bg-[#08111a]">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">Revenue OS</p>
                <h2 className="mt-1 text-2xl font-black">Customer pipeline</h2>
              </div>
              <TrendingUp className="h-6 w-6 text-cyan-300" />
            </header>
            <div className="divide-y divide-white/10">
              {pipeline.map(([stage, count, action]) => (
                <div key={stage} className="grid grid-cols-[1fr_auto] gap-4 px-5 py-4">
                  <div>
                    <p className="font-bold">{stage}</p>
                    <p className="mt-1 text-xs text-slate-400">{action}</p>
                  </div>
                  <p className="text-2xl font-black text-cyan-300">{count}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-white/10 bg-[#08111a]">
            <header className="border-b border-white/10 px-5 py-4">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-200">Customer protection</p>
              <h2 className="mt-1 text-2xl font-black">Pass-or-hold gates</h2>
            </header>
            <div className="space-y-3 p-5">
              {gates.map(([title, note, icon]) => {
                const Icon = icon;
                return (
                  <div key={title} className="flex gap-3 border border-white/10 bg-black/20 p-4">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="font-bold">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-400">{note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
          <section className="border border-white/10 bg-[#08111a]">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">Field operations</p>
                <h2 className="mt-1 text-2xl font-black">Technician workflow</h2>
              </div>
              <Wrench className="h-6 w-6 text-cyan-300" />
            </header>
            <div className="divide-y divide-white/10">
              {techBoard.map(([name, task, state]) => (
                <div key={name} className="grid gap-2 px-5 py-4 sm:grid-cols-[.7fr_1.3fr_auto] sm:items-center">
                  <p className="font-bold">{name}</p>
                  <p className="text-sm text-slate-300">{task}</p>
                  <span className="w-fit rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-cyan-200">
                    {state}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-white/10 bg-[#08111a] p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center bg-cyan-300/10 text-cyan-300">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">The owner story</p>
                <h2 className="mt-2 text-3xl font-black">From field reading to customer-approved next action.</h2>
              </div>
            </div>
            <ol className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                'Capture job context and authorized equipment readings.',
                'Guide the technician through a documented diagnostic sequence.',
                'Generate a human-reviewed evidence package for the customer.',
                'Record approval, milestone, closeout, and recurring-service opportunity.',
              ].map((step, index) => (
                <li key={step} className="border border-white/10 bg-black/20 p-4">
                  <p className="text-xs font-black text-cyan-300">0{index + 1}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="mt-6 border border-amber-300/20 bg-amber-300/5 p-5 text-sm leading-7 text-amber-50">
          <strong>Demo disclosure:</strong> Names, pipeline counts, jobs, and operating figures on this page are
          fictional and exist only to demonstrate the WISE² HVAC operating model. Production claims require
          verified customer evidence and approval.
        </div>
      </section>
    </main>
  );
}
