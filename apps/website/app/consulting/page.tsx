'use client';

import Link from 'next/link';
import { Footer } from '@/components/wise';
import { ArrowRight } from 'lucide-react';
import { CONSULTING_SERVICES } from '@/lib/wise-imp/knowledge';
import { PAYMENT_NOTE } from '@/lib/rate-card';

const FAQ = [
  {
    q: 'Do I need technical experience?',
    a: 'No. We handle the technical side. You need to know your business and be ready to make decisions.',
  },
  {
    q: 'What if the project is bigger than a session?',
    a: 'We scope work to fit the time. Larger items move to an Implementation Day, a Pilot Sprint, or a scoped build with a written statement of work.',
  },
  {
    q: 'Can you manage things afterward?',
    a: 'Yes. Managed AI & Operations retainers start at $397/month with included hours, and additional hours are billed at $175/hour.',
  },
  {
    q: 'Do you guarantee results?',
    a: 'No. We do not guarantee revenue, leads, rankings, savings, ROI, uptime percentages, or trading results. We commit to the scope written in your statement of work.',
  },
];

export default function ConsultingPage() {
  return (
    <>
      <main className="min-h-screen bg-[#050607] text-white">
        <section className="relative border-b border-white/10 bg-[#050607]">
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <div className="max-w-3xl">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#39FF14]">WISE² Consulting</p>
              <h1 className="text-5xl font-black leading-[0.93] text-white sm:text-6xl lg:text-7xl">Scoped AI &amp; Operations Consulting</h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-[#D4DAE2] sm:text-lg">
                Start with an audit, build with us in a working session, or put an operator on retainer. Every engagement is
                scoped in writing before work begins.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/consulting/audit" className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#39FF14] px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-[#050607] transition hover:bg-[#39FF14]/90">
                  Book an AI Business Audit
                  <ArrowRight size={16} />
                </Link>
                <Link href="/pricing" className="inline-flex min-h-12 items-center justify-center gap-2 border-2 border-[#39FF14] px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-[#39FF14] transition hover:bg-[#39FF14]/10">
                  Full Rate Card
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 bg-[#0A0E12] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-3xl font-black leading-tight sm:text-5xl">Services</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {CONSULTING_SERVICES.map((service) => (
                <div key={service.id} className="rounded-xl border border-white/10 bg-[#090C10] p-6">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#8FA0AE]">{service.duration}</p>
                  <h3 className="mt-2 text-xl font-bold text-white">{service.title}</h3>
                  <p className="mt-2 text-3xl font-black text-[#39FF14]">{service.price}</p>
                  <p className="mt-3 text-sm text-[#B7C0CB]">{service.description}</p>
                  <ul className="mt-4 space-y-2">
                    {service.deliverables.map((d) => (
                      <li key={d} className="flex gap-2 text-sm text-[#D4DAE2]">
                        <span className="text-[#39FF14]">✓</span>
                        {d}
                      </li>
                    ))}
                  </ul>
                  <Link href={service.href} className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-[#39FF14]">
                    Learn more <ArrowRight size={14} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-black leading-tight sm:text-5xl">Questions</h2>
            <div className="mt-12 space-y-6">
              {FAQ.map(({ q, a }) => (
                <div key={q} className="rounded-xl border border-white/10 bg-[#0A0E12] p-6">
                  <h3 className="text-lg font-bold text-white">{q}</h3>
                  <p className="mt-2 text-sm text-[#B7C0CB]">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-3">
            {PAYMENT_NOTE.map((line) => (
              <p key={line} className="text-xs leading-6 text-[#8FA0AE]">
                {line}
              </p>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
