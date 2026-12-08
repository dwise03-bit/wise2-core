import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#A5ACAF]/30 bg-[#020B1A] text-[#B8C4D4]">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="flex items-center gap-3.5 mb-4">
              <img
                src="/dogandponyshow-assets/uncle-tonys-owl-crest-3d.jpg"
                alt="Uncle Tony's Heritage Chef Owl Crest"
                className="h-12 w-12 rounded-xl object-cover border border-[#D5DCE2]/50"
              />
              <div>
                <div className="font-editorial text-lg font-bold text-[#FFFFFF]">
                  UNCLE TONY’S FREEZE DRY WISE™
                </div>
                <div className="text-[10px] tracking-[0.22em] text-[#D5DCE2] uppercase font-bold">
                  Signature Chef Owl Crest • Navy &amp; Silver Edition
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#A5B4C8]">
              Family-rooted heritage food platform built on culinary honesty, validated food safety, and authentic storytelling. Never a generic freeze-dried candy shop.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#FFFFFF] uppercase tracking-[0.2em] mb-4">
              Customer &amp; Partner Views
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/dogandponyshow/browse" className="hover:text-[#FFFFFF] transition-colors">Browse Pilot Candidates</Link></li>
              <li><Link href="/dogandponyshow/request" className="hover:text-[#FFFFFF] transition-colors">Request a Hometown Dish</Link></li>
              <li><Link href="/dogandponyshow/track" className="hover:text-[#FFFFFF] transition-colors">WISE TRACK Demo</Link></li>
              <li><Link href="/dogandponyshow/partner" className="hover:text-[#FFFFFF] transition-colors">Restaurant Partner Onboarding</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#FFFFFF] uppercase tracking-[0.2em] mb-4">
              Internal Workspaces (Demo Shell)
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/dogandponyshow/flavor-lab" className="hover:text-[#FFFFFF] transition-colors">WISE Flavor Lab &amp; Approval Gates</Link></li>
              <li><Link href="/dogandponyshow/admin" className="hover:text-[#FFFFFF] transition-colors">Admin Operations &amp; Audit Log</Link></li>
            </ul>
            <p className="mt-4 text-xs text-[#8D9EB5] leading-relaxed">
              SEEDED DEMO MODE: No live payments, carrier shipments, or outbound SMS/emails are triggered. Freeze-drying is not a pathogen kill step.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>© Uncle Tony’s Freeze Dry WISE™ • Family Presentation &amp; Engineering Build</span>
          <span className="text-[#D5DCE2] font-bold tracking-widest uppercase">WISE² — Two Minds. One Vision.</span>
        </div>
      </div>
    </footer>
  );
}
