import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Gauge, Zap, CheckCircle2, BarChart3, Users } from 'lucide-react';
import { HVAC_FIELD_TECH_CANONICAL, isFieldTechWebLive } from '@wise2/hvac-platform';

export const metadata = {
  title: 'WISE² HVAC Solutions — Powered by Revenue OS',
  description: 'A focused HVAC operating solution for guided diagnostics, documented workflows, faster technician onboarding, and measurable service improvement.',
};

export default function HvacPage() {
  const fieldTechLive = isFieldTechWebLive();

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#050607] text-white">
      {/* Hero */}
      <section className="relative border-b border-white/10 bg-[#050607]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,116,26,0.30),transparent_28%),radial-gradient(circle_at_74%_35%,rgba(14,165,233,0.16),transparent_26%),linear-gradient(120deg,#02070C,#08111B_54%,#090605)]" />
        <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(220,231,239,0.65)_1px,transparent_1px),linear-gradient(90deg,rgba(220,231,239,0.65)_1px,transparent_1px)] [background-size:72px_72px]" />
        <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:px-8">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-[#8EDBFF]">
              WISE² HVAC Solutions · Powered by Revenue OS
            </p>
            <h1 className="text-5xl font-black leading-[0.93] text-white sm:text-6xl lg:text-7xl">
              More calls. Faster onboarding. Better proof.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[#D4DAE2] sm:text-lg">
              WISE² helps HVAC teams capture real equipment data, follow documented diagnostic workflows, and turn field readings into clear next actions—while keeping technicians and customer approval in control.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/contractor"
                className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#DCE7EF] px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-[#050607] transition duration-200 hover:-translate-y-0.5 hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#8EDBFF] focus:ring-offset-2 focus:ring-offset-[#050607]"
              >
                Book Discovery
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/contractor"
                className="inline-flex min-h-12 items-center justify-center gap-2 border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white transition duration-200 hover:-translate-y-0.5 hover:border-[#8EDBFF]/70 hover:bg-[#8EDBFF]/10 focus:outline-none focus:ring-2 focus:ring-[#8EDBFF] focus:ring-offset-2 focus:ring-offset-[#050607]"
              >
                See Revenue OS
              </Link>
            </div>
          </div>

          <div className="border border-[#FF8A3D]/35 bg-[#080B0E]/92 p-5 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 text-[11px] uppercase tracking-[0.18em] text-[#8FA0AE]">
              <span>WISE² HVAC Solutions</span>
              <span className="text-[#8EDBFF]">Revenue Operations</span>
            </div>
            <div className="mt-5 space-y-4">
              {[
                { label: 'Guided Diagnostics', value: 'Technician-reviewed' },
                { label: 'Connected Tools', value: 'One field workflow' },
                { label: 'Diagnostic Workflow', value: 'Documented process' },
                { label: 'Revenue OS', value: 'Reusable operating layer' },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-3 border-l border-[#8EDBFF]/30 pl-4 py-2">
                  <Gauge className="mt-0.5 h-5 w-5 flex-none text-[#8EDBFF]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{item.label}</p>
                    <p className="text-[11px] text-[#8FA0AE]">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="wisespec-heading" className="border-b border-white/10 bg-[#08111B] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#8EDBFF]">WISE² Spatial Telemetry</p>
            <h2 id="wisespec-heading" className="text-3xl font-black text-white sm:text-4xl">WiseSpec 3D equipment workbench</h2>
            <p className="mt-3 max-w-2xl text-[#D4DAE2]">Explore equipment, inspect components and share spatial views. Training readings are simulated; physical telemetry requires an authenticated, verified source.</p>
          </div>
          <a href="/hvac/" className="inline-flex min-h-12 items-center justify-center gap-2 border border-[#8EDBFF]/70 bg-[#8EDBFF]/10 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white hover:bg-[#8EDBFF]/20 focus:outline-none focus:ring-2 focus:ring-[#8EDBFF]">Open WiseSpec 3D <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </section>

      <section
        aria-labelledby="office-field-heading"
        className="border-b border-white/10 bg-[#0A0E12] px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#8EDBFF]">
            Office and field together
          </p>
          <h2 id="office-field-heading" className="text-2xl font-black text-white sm:text-3xl">
            WISE² Contractor OS and HVAC field tools
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B7C0CB]">
            <Link href="/contractor" className="font-semibold text-[#8EDBFF] underline-offset-4 hover:underline">
              WISE² Contractor OS
            </Link>{' '}
            is for the office side of the business—leads, estimates, scheduling, invoices, and crew coordination for
            multi-trade contractors. That experience is still being built; what you see on the Contractor OS page is a
            guided preview, not a finished product you can run day to day yet.
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#B7C0CB]">
            On the technical side,{' '}
            <a href="/hvac/" className="font-semibold text-[#8EDBFF] underline-offset-4 hover:underline">
              WiseSpec 3D
            </a>{' '}
            lets you walk through HVAC equipment in 3D with simulated readings unless verified live telemetry is connected.{' '}
            {fieldTechLive ? (
              <Link
                href={HVAC_FIELD_TECH_CANONICAL}
                className="font-semibold text-[#8EDBFF] underline-offset-4 hover:underline"
              >
                Field Tech
              </Link>
            ) : (
              <span className="font-semibold text-[#C9CED6]">Field Tech</span>
            )}{' '}
            {!fieldTechLive ? (
              <>is on the way for the web—technician workflows will land here when the web preview is ready.</>
            ) : (
              <>supports technician workflows on the web.</>
            )}
          </p>
        </div>
      </section>

      {/* Key Features */}
      <section className="border-b border-white/10 bg-[#0A0E12] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#8EDBFF]">
              What Technicians Get
            </p>
            <h2 className="mt-4 text-3xl font-black leading-tight sm:text-5xl">
              Field knowledge, turned into a repeatable operating system.
            </h2>
          </div>
          <div className="grid gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-2">
            {[
              {
                title: 'Smart Tool Connectivity',
                description: 'Connect digital manifolds, multimeters, vacuum gauges, and wireless probes. Data flows directly into the app. One source of truth.',
                icon: Zap,
              },
              {
                title: 'AI HVAC Analysis',
                description: 'Real-time analysis compares readings against system nameplate. Calculates superheat/subcooling. Identifies probable causes in seconds.',
                icon: Gauge,
              },
              {
                title: 'Recommended Actions',
                description: 'Based on diagnosis, WISE² suggests next steps: "Check airflow, inspect filter, verify charge." Technician knows exactly what to do.',
                icon: CheckCircle2,
              },
              {
                title: 'Documented Evidence',
                description: 'Photos, readings, diagnosis, and recommendations saved to job record. Customer sees the data. Trust increases.',
                icon: BarChart3,
              },
            ].map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="min-h-64 bg-[#090C10] p-6">
                  <Icon className="h-6 w-6 text-[#8EDBFF]" aria-hidden="true" />
                  <h3 className="mt-8 text-2xl font-black text-white">{feature.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-[#B7C0CB]">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* The Diagnostic Workflow */}
      <section className="border-b border-white/10 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-black sm:text-4xl mb-8">The Workflow</h2>
          <div className="space-y-3 md:columns-2 md:gap-4 lg:columns-3">
            {[
              { num: '1', title: 'Connect Tools', desc: 'Bluetooth connects digital manifold, multimeter, gauges to phone.' },
              { num: '2', title: 'Capture Readings', desc: 'Technician selects equipment. WISE² guides measurement sequence.' },
              { num: '3', title: 'Real-Time Analysis', desc: 'AI compares readings against nameplate, calculates key metrics.' },
              { num: '4', title: 'Diagnosis', desc: 'Probable cause identified: "High superheat = starved evaporator"' },
              { num: '5', title: 'Recommendations', desc: 'WISE² lists next steps: check filter, inspect coil, verify charge.' },
              { num: '6', title: 'Document & Share', desc: 'Save photos, readings, diagnosis to customer record.' },
            ].map((item) => (
              <div key={item.num} className="mb-3 break-inside-avoid border border-white/10 bg-[#090C10] p-4 md:mb-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#8EDBFF] text-xs font-black text-[#050607]">
                    {item.num}
                  </div>
                  <div>
                    <h3 className="font-black text-white text-sm">{item.title}</h3>
                    <p className="mt-1 text-xs text-[#B7C0CB]">{item.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="border-b border-white/10 bg-[#0A0E12] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div
            className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4"
            data-layout-check="hvac-overview-metrics"
          >
            {[
              { label: 'Diagnostic Guidance', value: 'Human-reviewed', icon: Gauge },
              { label: 'Field Inputs', value: 'Connected', icon: Zap },
              { label: 'Service Evidence', value: 'Documented', icon: CheckCircle2 },
              { label: 'Team Onboarding', value: 'Repeatable', icon: Users },
            ].map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  data-layout-tile
                  className="min-w-0 border border-white/10 bg-[#090C10] p-4 sm:p-6"
                >
                  <Icon className="h-6 w-6 text-[#8EDBFF]" aria-hidden="true" />
                  <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[#8FA0AE] sm:text-sm sm:tracking-[0.18em]">
                    {metric.label}
                  </p>
                  <p className="mt-2 break-words text-lg font-black leading-tight text-[#8EDBFF] sm:text-2xl lg:text-3xl">
                    {metric.value}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-8 border border-white/10 bg-[#DCE7EF] p-6 text-[#050607] sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:p-10">
          <div>
            <h2 className="text-3xl font-black leading-tight">Ready for a protected HVAC discovery session?</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-[#26313A]">
              We listen first, document the current workflow, confirm the highest-value bottleneck, and define a focused pilot with measurable acceptance criteria. Confidential implementation details are exchanged only under appropriate mutual protection.
            </p>
          </div>
          <Link href="/case-studies/hvac" className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#050607] px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#111A22] focus:outline-none focus:ring-2 focus:ring-[#050607] focus:ring-offset-2 focus:ring-offset-[#DCE7EF]">
            Start a Discovery Session
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
