import type { Metadata } from 'next';
import Link from 'next/link';
import { stationDocuments } from '@/lib/station-documents';

export const metadata: Metadata = {
  title: 'The Station | WISE²',
  description: 'The Station: Clients · Sites · Operations. The WISE² operations hub and document room.',
  alternates: { canonical: 'https://wise2.net/station' },
};

const areas = [
  { name: 'Clients', body: 'Intake, onboarding, and delivery for WISE² client work.', href: 'https://onboarding.wise2.net/', cta: 'Client onboarding' },
  { name: 'Sites', body: 'The WISE² public sites and products.', href: '/products', cta: 'Products' },
  { name: 'Operations', body: 'Consulting, audits, and the systems behind delivery.', href: '/consulting', cta: 'Consulting' },
];

export default function StationPage() {
  const published = stationDocuments.filter((d) => d.href);
  return (
    <main className="min-h-screen bg-[#050706] px-6 py-16 text-[#e9fff2]">
      <div className="mx-auto max-w-5xl">
        <p className="text-[10px] font-bold uppercase tracking-[.32em] text-[#75eeb0]">WISE² · The Station</p>
        <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">The Station</h1>
        <p className="mt-3 text-lg text-white/70">Clients · Sites · Operations</p>

        <section className="mt-12 grid gap-4 md:grid-cols-3" aria-label="Station areas">
          {areas.map((a) => (
            <div key={a.name} className="rounded-2xl border border-[#51d98e]/30 bg-[#071b16] p-6">
              <h2 className="text-xl font-black">{a.name}</h2>
              <p className="mt-2 text-sm leading-6 text-[#c7e8d7]/70">{a.body}</p>
              <Link href={a.href} className="mt-4 inline-block text-xs font-bold uppercase tracking-[.16em] text-[#75eeb0]">{a.cta} →</Link>
            </div>
          ))}
        </section>

        <section id="documents" className="mt-16" aria-label="Documents">
          <h2 className="text-2xl font-black">Documents</h2>
          <p className="mt-2 text-sm text-white/65">
            {published.length === 0
              ? 'The WISE² document set is being prepared for publication. Documents are released here once approved; drafts are marked for attorney review.'
              : 'Published WISE² documents. Legal items are working drafts and require attorney review before execution.'}
          </p>
          <ul className="mt-6 divide-y divide-white/10 border border-white/10">
            {stationDocuments.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold">{d.id} · {d.title}</p>
                  <p className="text-xs text-white/50">{d.category}{d.note ? ` — ${d.note}` : ''}</p>
                </div>
                {d.href ? (
                  <a href={d.href} className="text-xs font-bold uppercase tracking-[.14em] text-[#75eeb0]" rel="noopener">Open →</a>
                ) : (
                  <span className="text-xs uppercase tracking-[.14em] text-white/40">Pending publication</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-2xl border border-[#51d98e]/30 bg-[#071b16] p-6">
          <h2 className="text-xl font-black">The Dog &amp; Pony Show</h2>
          <p className="mt-2 text-sm leading-6 text-[#c7e8d7]/70">
            The list above stays pending on the public Station until documents are approved for general publication.
            The family review copies for Uncle Steve and the uncles are in the unlisted Dog &amp; Pony Show at /dogandpony.
          </p>
          <Link href="/dogandpony" className="mt-4 inline-block text-xs font-bold uppercase tracking-[.16em] text-[#75eeb0]">Open The Dog &amp; Pony Show →</Link>
        </section>

        <footer className="mt-16 flex flex-wrap gap-6 border-t border-white/10 pt-6 text-xs text-white/60">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
          <Link href="/dogandpony">The Dog &amp; Pony Show</Link>
          <Link href="/">WISE² Home</Link>
        </footer>
      </div>
    </main>
  );
}
