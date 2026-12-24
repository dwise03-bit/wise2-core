import Link from 'next/link';
import { HvacPlatformNav, isFieldTechWebLive } from '@wise2/hvac-platform';

export const metadata = {
  title: 'WISE² Field Tech — WISE² HVAC',
  description: 'Technician workflows and field diagnostics for WISE² HVAC.',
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
            <p className="mt-4 text-base leading-7 text-[#D4DAE2]">
              WISE² Field Tech is available on the web. If the workspace does not open right away, refresh the page or
              return to the platform overview.
            </p>
          ) : (
            <>
              <p className="mt-4 text-base leading-7 text-[#D4DAE2]">
                The WISE² Field Tech web app is not online yet. Technician workflows, diagnostics, and job tools will
                open here once the web workspace launches.
              </p>
              <p className="mt-4 rounded-md border border-[#8EDBFF]/30 bg-[#8EDBFF]/10 px-4 py-3 text-sm text-[#D4DAE2]">
                <strong className="font-semibold text-white">Available now:</strong> Use the Android install portal for
                mobile access, explore WiseSpec 3D, or review the WISE² HVAC platform overview.
              </p>
            </>
          )}
          <div className="mt-8 flex flex-col gap-3 md:flex-row md:flex-wrap">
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
