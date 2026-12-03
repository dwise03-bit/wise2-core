'use client';

import React from 'react';
import Link from 'next/link';
import { PublicFooter } from '@/components/navigation';
import { MasterNav } from '@/components/MasterNav';
import {
  ONE_TIME_ENGAGEMENTS,
  RETAINERS,
  RETAINER_TERMS,
  PAYMENT_NOTE,
  type RateCardItem,
} from '@/lib/rate-card';

function RateCard({ item, highlight = false }: { item: RateCardItem; highlight?: boolean }) {
  return (
    <div
      className={`border p-8 transition ${
        highlight ? 'border-[#00D9FF] bg-[#0a0f1a]/80' : 'border-[#00D9FF]/30 bg-[#0a0f1a]/50 hover:border-[#00D9FF]'
      }`}
    >
      <h3 className="text-2xl font-black uppercase tracking-tight mb-2 text-white">{item.name}</h3>
      <p className="text-sm text-[#D1D5DB] mb-6">{item.description}</p>
      <div className="mb-6 border-t border-[#00D9FF]/20 pt-6">
        <div className="text-4xl font-black text-[#00D9FF]">{item.price}</div>
        <div className="text-xs text-[#B7C0CB] mt-2 uppercase tracking-[0.1em]">{item.scope}</div>
      </div>
      <div className="space-y-3">
        {item.includes.map((feature) => (
          <div key={feature} className="flex items-start gap-3">
            <span className="text-[#00FF7F] font-bold text-sm flex-shrink-0 mt-0.5">✓</span>
            <span className="text-xs text-[#D1D5DB]">{feature}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <>
      <MasterNav />
      <main className="bg-[#050607] min-h-screen text-white">
        {/* Hero */}
        <section className="pt-20 pb-12 px-5 sm:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#00FF7F] mb-6">
              WISE² Rate Card — Proposed List Pricing
            </p>
            <h1 className="text-5xl sm:text-6xl font-black uppercase tracking-tight mb-6">
              Clear, Scoped <span className="text-[#00D9FF]">Pricing</span>
            </h1>
            <p className="text-lg text-[#D1D5DB] mb-4 max-w-3xl mx-auto">
              Fixed-scope engagements and capped monthly retainers. Every engagement is defined in a written
              statement of work before work begins.
            </p>
          </div>
        </section>

        {/* One-time engagements */}
        <section className="px-5 pb-16 sm:px-8">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-black uppercase tracking-tight mb-8">One-Time Engagements</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {ONE_TIME_ENGAGEMENTS.map((item) => (
                <RateCard key={item.id} item={item} highlight={item.id === 'pilot'} />
              ))}
            </div>
          </div>
        </section>

        {/* Retainers */}
        <section className="px-5 pb-16 sm:px-8">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-black uppercase tracking-tight mb-8">Managed AI &amp; Operations Retainers</h2>
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {RETAINERS.map((item) => (
                <RateCard key={item.id} item={item} highlight={item.id === 'operate'} />
              ))}
            </div>
            <div className="border border-[#00D9FF]/30 bg-[#0a0f1a]/50 p-8">
              <h3 className="text-lg font-black uppercase tracking-tight mb-4">Retainer Terms</h3>
              <ul className="space-y-3">
                {RETAINER_TERMS.map((term) => (
                  <li key={term} className="flex items-start gap-3">
                    <span className="text-[#00FF7F] font-bold text-sm flex-shrink-0 mt-0.5">✓</span>
                    <span className="text-sm text-[#D1D5DB]">{term}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Payment note */}
        <section className="px-5 pb-16 sm:px-8">
          <div className="max-w-4xl mx-auto border border-white/10 bg-[#0a0f1a]/40 p-8">
            <h3 className="text-lg font-black uppercase tracking-tight mb-4">Payment Terms &amp; Notes</h3>
            <div className="space-y-3">
              {PAYMENT_NOTE.map((line) => (
                <p key={line} className="text-sm text-[#D1D5DB] leading-6">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 py-20 sm:px-8 bg-[#0a0f1a] border-t border-[#00D9FF]/30">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl sm:text-5xl font-black uppercase tracking-tight mb-6">Talk to WISE²</h2>
            <p className="text-lg text-[#D1D5DB] mb-10">
              Tell us what you want to build and we will recommend the right engagement and send a written quote.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link
                href="/consulting/audit"
                className="px-8 py-4 bg-[#00D9FF] text-[#050607] font-bold uppercase tracking-[0.1em] text-sm hover:bg-[#39FF14] transition"
              >
                Book an AI Business Audit
              </Link>
              <Link
                href="/contact"
                className="px-8 py-4 border border-[#00D9FF] text-[#00D9FF] font-bold uppercase tracking-[0.1em] text-sm hover:bg-[#00D9FF]/10 transition"
              >
                Request a Quote
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
