import Link from 'next/link';
import { HvacPlatformNav } from '@wise2/hvac-platform';

/**
 * Reached when Next.js serves `/hvac` (local dev or misconfigured nginx).
 * Production should route `/hvac/` to the WiseSpec static bundle before the website.
 */
export default function HvacWiseSpecEntryFallback() {
  return (
    <>
      <HvacPlatformNav activeId="wisespec" />
      <main className="min-h-screen bg-[#050607] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-black sm:text-4xl">WiseSpec 3D</h1>
          <p className="mt-4 text-base leading-7 text-[#D4DAE2]">
            On production, this URL opens the WiseSpec 3D spatial workbench. Training readings are simulated unless
            authenticated physical telemetry is connected and verified.
          </p>
          <p className="mt-4 text-sm text-[#94A3B8]">
            If you see this page on www.wise2.net, nginx is forwarding <code className="text-[#8EDBFF]">/hvac</code>{' '}
            to the website instead of the WiseSpec bundle. Apply{' '}
            <code className="text-[#8EDBFF]">infrastructure/nginx/wise2.net-hvac-platform.snippet.conf</code>.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/hvac/overview"
              className="inline-flex min-h-12 items-center justify-center border border-[#8EDBFF]/60 bg-[#8EDBFF]/10 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em]"
            >
              Platform overview
            </Link>
            <a
              href="https://www.wise2.net/hvac/"
              className="inline-flex min-h-12 items-center justify-center border border-white/20 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em]"
            >
              Open live WiseSpec
            </a>
          </div>
        </div>
      </main>
    </>
  );
}