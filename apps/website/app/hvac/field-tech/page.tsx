import Link from 'next/link';
import { HvacPlatformNav, isFieldTechWebLive } from '@wise2/hvac-platform';

export const metadata = {
  title: 'WISE² Field Tech — Web preview',
  description: 'Field technician workflow for WISE² HVAC (web preview when hosted).',
};

export default function HvacFieldTechGatewayPage() {
  const live = isFieldTechWebLive();

  return (
    <>
      <HvacPlatformNav activeId="field-tech" />
      <main className="min-h-screen bg-[#050607] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-black sm:text-4xl">WISE² Field Tech</h1>
          {live ? (
            <p className="mt-4 text-[#D4DAE2]">
              Field Tech is configured as live. If the app does not load, confirm nginx proxies{' '}
              <code className="text-[#8EDBFF]">/hvac/field-tech</code> to the wise-hvac-demo service on port 3024.
            </p>
          ) : (
            <>
              <p className="mt-4 text-base leading-7 text-[#D4DAE2]">
                The public web preview is not hosted at this path yet. The Field Tech app ships from{' '}
                <code className="text-[#8EDBFF]">apps/wise-hvac-demo</code> and will live here once nginx and DNS are
                aligned (see platform deployment notes). Use the Android install portal or platform overview in the
                meantime.
              </p>
              <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                <strong className="font-semibold">Not a dead link:</strong> hvac.wise2.net is not the canonical entry.
                Do not publish that hostname until Cloudflare tunnel health is restored.
              </p>
            </>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/hvac/overview"
              className="inline-flex min-h-12 items-center justify-center border border-[#8EDBFF]/60 bg-[#8EDBFF]/10 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em]"
            >
              Platform overview
            </Link>
            <Link
              href="/fieldtech"
              className="inline-flex min-h-12 items-center justify-center border border-white/20 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em]"
            >
              Android downloads
            </Link>
            <Link
              href="/hvac/"
              className="inline-flex min-h-12 items-center justify-center border border-white/20 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em]"
            >
              WiseSpec 3D
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}