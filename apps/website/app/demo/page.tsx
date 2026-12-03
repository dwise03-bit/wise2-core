import type { Metadata } from 'next';
import Link from 'next/link';
import {
  categoryOrder,
  demoDocHref,
  demoDocuments,
  demoZip,
  type DemoDocument,
} from '@/lib/demo-documents';

export const metadata: Metadata = {
  title: 'WISE² Demo Room | Family Review',
  description: 'Private WISE² document demo room for family review. Working drafts — not for general publication.',
  robots: { index: false, follow: false },
};

function DocsIn(category: DemoDocument['category']) {
  return demoDocuments.filter((d) => d.category === category);
}

export default function DemoRoomPage() {
  const totalPages = demoDocuments.reduce((n, d) => n + d.pages, 0);

  return (
    <main className="min-h-screen bg-[#0B1220] text-[#E8F4FF]">
      <header className="border-b border-[#00D4FF]/20 bg-[#070C16]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="text-xl font-black tracking-[.18em] text-[#00D4FF]">
            WISE<sup>2</sup>
          </Link>
          <nav className="flex flex-wrap gap-5 text-[11px] font-bold uppercase tracking-[.16em] text-white/55">
            <Link href="/station" className="hover:text-[#00D4FF]">The Station</Link>
            <Link href="/privacy" className="hover:text-[#00D4FF]">Privacy</Link>
            <Link href="/terms" className="hover:text-[#00D4FF]">Terms</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-14">
        <p className="text-[10px] font-bold uppercase tracking-[.32em] text-[#00D4FF]">
          Private review room · Not indexed
        </p>
        <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">Demo Room for Uncles</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-white/70">
          Twelve WISE² business documents for family review with Uncle Steve and the uncles.
          This page is unlisted (not in the sitemap, not offered to search engines). Share the link directly.
          The public Station at <Link href="/station" className="text-[#00D4FF] underline-offset-2 hover:underline">/station</Link> still
          keeps these files marked pending publication.
        </p>

        <div className="mt-8 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-5 py-4 text-sm leading-6 text-amber-100">
          <p className="font-bold uppercase tracking-[.14em] text-amber-300">Working drafts — not executed agreements</p>
          <p className="mt-2">
            Legal templates require review by a licensed attorney before execution. The financial forecast uses
            example inputs, not audited results. Identifiers such as EIN, SOSID, and home street address are
            withheld and shown only as on-file placeholders.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href={demoDocHref(demoZip.file)}
            download
            className="inline-flex items-center rounded-full bg-[#00D4FF] px-6 py-3 text-xs font-black uppercase tracking-[.16em] text-[#0B1220] hover:bg-[#7AE7FF]"
          >
            {demoZip.title} · {demoZip.count} PDFs · {demoZip.sizeLabel}
          </a>
          <p className="text-xs text-white/50">{totalPages} pages across 12 documents.</p>
        </div>

        {categoryOrder.map((category) => {
          const docs = DocsIn(category);
          if (docs.length === 0) return null;
          return (
            <section key={category} className="mt-12" aria-labelledby={`cat-${category}`}>
              <h2 id={`cat-${category}`} className="text-sm font-black uppercase tracking-[.22em] text-[#00D4FF]">
                {category}
              </h2>
              <ul className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#10182A]">
                {docs.map((d) => {
                  const href = demoDocHref(d.file);
                  return (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">
                          {d.id} · {d.title}
                        </p>
                        <p className="mt-1 text-xs text-white/50">
                          {d.pages} {d.pages === 1 ? 'page' : 'pages'} · {d.sizeLabel}
                          {d.badge ? ` · ${d.badge}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-[#00D4FF]/60 px-4 py-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#00D4FF] hover:bg-[#00D4FF]/10"
                        >
                          View PDF
                        </a>
                        <a
                          href={href}
                          download
                          className="rounded-full bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[.14em] text-white hover:bg-white/20"
                        >
                          Download
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <footer className="mt-16 border-t border-white/10 pt-6 text-xs text-white/50">
          <p>© 2026 WISE2 LLC, a North Carolina limited liability company. For family review only.</p>
          <div className="mt-3 flex flex-wrap gap-5">
            <Link href="/station" className="hover:text-[#00D4FF]">The Station</Link>
            <Link href="/privacy" className="hover:text-[#00D4FF]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#00D4FF]">Terms of Service</Link>
            <Link href="/" className="hover:text-[#00D4FF]">WISE² Home</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
