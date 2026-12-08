import Link from "next/link";
import { ShieldCheck, ArrowRight, Sparkles, Compass, CheckCircle2, Star } from "lucide-react";

const EDITORIAL_CRAVINGS = [
  {
    id: "PILOT-01",
    title: "Signature NY-Style Shrimp Egg Rolls",
    region: "Long Island & NYC → Texas & Nationwide",
    method: "FROZEN (LEAD PILOT)",
    img: "/dogandponyshow-assets/hero-ny-egg-rolls.jpg",
    blurb: "Blistered golden wrapper packed with plump shrimp, crisp cabbage & scallions, paired with amber duck sauce & hot mustard.",
  },
  {
    id: "PILOT-03",
    title: "Braised Beef & Aromatic Broth",
    region: "Hometown Noodle & Soup Houses",
    method: "FREEZE-DRIED CANDIDATE",
    img: "/dogandponyshow-assets/dish-savory-broth.jpg",
    blurb: "Rich golden-amber broth engineered for intense aroma retention and effortless hot-water restoration.",
  },
  {
    id: "CONCEPT-04",
    title: "Slow-Smoked Cast-Iron Ribs",
    region: "Regional Smokehouse Classics",
    method: "FROZEN / COOK-AT-HOME",
    img: "/dogandponyshow-assets/dish-smoked-ribs.jpg",
    blurb: "Caramelized bark and smoky tenderness evaluated for vacuum-sealed cold-chain travel.",
  },
  {
    id: "CONCEPT-05",
    title: "Prime Neighborhood Steakhouse Cut",
    region: "Iconic Local Steakhouses",
    method: "COOK-AT-HOME / FROZEN",
    img: "/dogandponyshow-assets/steak-concept.png",
    blurb: "Steakhouse-caliber regional specialties explored through qualified partner restaurant trials.",
  },
];

export default function HomePage() {
  return (
    <div className="texture-grain">
      {/* 1. FULL-BLEED CINEMATIC FOOD HERO (DALLAS COWBOYS NAVY & CHROME SILVER) */}
      <section className="relative min-h-[84vh] flex items-center overflow-hidden border-b border-[#A5ACAF]/30">
        <img
          src="/dogandponyshow-assets/hero-ny-egg-rolls.jpg"
          alt="Cinematic editorial concept of crispy New York-style Chinese shrimp egg rolls with duck sauce and hot mustard"
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
        />

        {/* Deep Cowboys Navy Theatrical Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#031024]/96 via-[#041E42]/76 to-[#041E42]/18"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#031024] via-transparent to-[#031024]/45"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D5DCE2]/55 bg-[#041E42]/85 backdrop-blur-md px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.26em] text-[#E4EAF0] mb-6 shadow-[0_6px_20px_rgba(0,53,148,0.4)]">
              <Star className="h-3.5 w-3.5 fill-[#D5DCE2] text-[#D5DCE2]" />
              Family Heritage • Texas ↔ New York
            </div>

            <h1 className="font-editorial text-3d-white text-4xl sm:text-6xl lg:text-[78px] font-bold leading-[1.02] tracking-[-0.02em]">
              The food you miss.{" "}
              <span className="text-silver-foil block mt-1">Closer than ever.</span>
            </h1>

            <p className="text-pop-shadow mt-6 max-w-xl text-base sm:text-[18px] leading-[1.68] text-[#EDF3FA]">
              Born from Uncle Tony’s real trips between Texas and New York for authentic Chinese shrimp egg rolls. Tell us the signature hometown dish you crave — we pair it with the right preservation method and only launch what passes real culinary and food-safety testing.
            </p>

            {/* Frosted Navy-Chrome Search / Request Bar */}
            <form
              action="/dogandponyshow/request"
              method="GET"
              className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl rounded-2xl sm:rounded-full border border-[#D5DCE2]/55 bg-[#041E42]/88 p-2 shadow-[0_24px_60px_rgba(2,10,24,0.8)] backdrop-blur-xl"
            >
              <label htmlFor="heroDishQuery" className="sr-only">
                Search or request a hometown dish
              </label>
              <input
                id="heroDishQuery"
                name="dish"
                type="text"
                placeholder="e.g., NY Shrimp Egg Rolls -> Dallas, TX"
                className="flex-1 min-h-[48px] bg-transparent px-4 text-sm text-[#FFFFFF] placeholder:text-[#B8C6DA] focus:outline-none"
              />
              <button
                type="submit"
                className="btn-silver-luxury min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full px-7 text-sm font-bold tracking-wide shrink-0"
              >
                Request Dish <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs">
              <Link
                href="/dogandponyshow/browse"
                className="inline-flex items-center gap-2 rounded-full border border-[#D5DCE2]/45 bg-[#003594]/70 backdrop-blur-md px-4 py-2 font-bold text-[#FFFFFF] hover:bg-[#003594] transition-colors"
              >
                Explore Pilot Evaluation Queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <span className="text-[#CBD6E4] drop-shadow">
                Editorial Concept Visual • Seeded Demo Mode
              </span>
            </div>
          </div>
        </div>

        {/* Floating Heritage Chef Owl Seal Bottom-Right */}
        <div className="hidden lg:flex items-center gap-3 absolute bottom-7 right-8 z-10 rounded-2xl border border-[#D5DCE2]/45 bg-[#041E42]/88 backdrop-blur-md px-4 py-2.5 shadow-2xl">
          <img
            src="/dogandponyshow-assets/uncle-tonys-owl-crest-3d.jpg"
            alt="Uncle Tony's Heritage Chef Owl Crest"
            className="h-12 w-12 rounded-lg object-cover border border-[#D5DCE2]/50"
          />
          <div className="text-left">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFFFFF]">
              Uncle Tony’s Heritage Seal
            </div>
            <div className="text-[11px] text-[#C5D2E3]">
              NY Shrimp Egg Rolls • Pilot-01
            </div>
          </div>
        </div>
      </section>

      {/* 2. CHAMPIONSHIP NAVY & SILVER PILLAR RIBBON */}
      <div className="relative z-10 border-b border-[#A5ACAF]/30 bg-gradient-to-r from-[#041E42] via-[#003594] to-[#041E42]">
        <div className="text-pop-shadow mx-auto max-w-[1280px] px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFFFFF]">
          <span>Family-Rooted Heritage</span>
          <span className="hidden sm:inline text-[#D5DCE2]/70">★</span>
          <span>Frozen • Cook-at-Home • Freeze-Dried</span>
          <span className="hidden sm:inline text-[#D5DCE2]/70">★</span>
          <span>Qualified Food-Safety Gates</span>
          <span className="hidden sm:inline text-[#D5DCE2]/70">★</span>
          <span>Never Generic Candy</span>
        </div>
      </div>

      {/* 3. PHOTO-LED CULINARY SHOWCASE ON WALNUT CHOPPING BOARD */}
      <section className="wood-chopping-board relative z-10 py-20 sm:py-24 border-b border-[#A5ACAF]/25">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <div className="text-pop-shadow text-xs font-bold uppercase tracking-[0.26em] text-[#D5DCE2] mb-3">
                Method Follows the Food
              </div>
              <h2 className="font-editorial text-3d-white text-3xl sm:text-5xl font-bold leading-tight">
                Real hometown cravings.{" "}
                <span className="text-silver-foil">Crafted to travel.</span>
              </h2>
            </div>
            <Link
              href="/dogandponyshow/browse"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[#D5DCE2]/55 bg-[#041E42] px-5 text-xs font-bold uppercase tracking-widest text-[#FFFFFF] hover:bg-[#003594] transition-colors"
            >
              View All Feasibility Gates <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {EDITORIAL_CRAVINGS.map((item) => (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-[26px] border border-[#A5ACAF]/30 bg-[#051B3B] shadow-[0_24px_60px_rgba(2,10,24,0.75)] hover:border-[#FFFFFF]/70 transition-all duration-300"
              >
                <div className="relative h-72 sm:h-80 overflow-hidden">
                  <img
                    src={item.img}
                    alt={`${item.title} editorial culinary concept`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#031024] via-[#041E42]/35 to-transparent" />

                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[#D5DCE2]/65 bg-[#041E42]/90 backdrop-blur-md px-3.5 py-1 text-[10px] font-bold tracking-[0.16em] text-[#FFFFFF] uppercase">
                      {item.method}
                    </span>
                    <span className="rounded-full bg-[#003594]/90 border border-[#D5DCE2]/50 px-3 py-1 text-[10px] font-bold tracking-wider text-[#FFFFFF] uppercase">
                      Concept Visual
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-6 right-6">
                    <div className="text-pop-shadow text-[11px] font-bold uppercase tracking-[0.2em] text-[#E4EAF0]">
                      {item.region}
                    </div>
                    <h3 className="font-editorial text-3d-white text-2xl sm:text-3xl font-bold mt-1">
                      {item.title}
                    </h3>
                  </div>
                </div>

                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#041936]">
                  <p className="text-sm text-[#C8D4E4] leading-relaxed max-w-md">{item.blurb}</p>
                  <Link
                    href={`/dogandponyshow/request?dish=${encodeURIComponent(item.title)}`}
                    className="btn-silver-luxury min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold shrink-0"
                  >
                    Request <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 text-center text-xs text-[#9AAEC7]">
            Transparency Note: Editorial culinary visuals above illustrate target dish standards. Real studio product photography is captured only after recipe lock and qualified food-safety approval.
          </p>
        </div>
      </section>

      {/* 4. AUTHENTIC FAMILY ORIGIN STORY */}
      <section className="relative z-10 border-t border-[#A5ACAF]/25 py-20 sm:py-24 bg-gradient-to-b from-[#041B3B] to-[#031024]">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="wood-board-frame rounded-[26px] p-4">
                <div className="rounded-2xl border border-[#D5DCE2]/35 bg-[#031024] p-2">
                  <img
                    src="/dogandponyshow-assets/uncle-tony-family-reference.jpg"
                    alt="Original family reference photograph featuring Uncle Tony in a light blue shirt with family members"
                    className="w-full rounded-xl object-cover shadow-lg"
                  />
                </div>
                <p className="mt-3.5 px-2 text-center text-[11px] leading-relaxed text-[#B8C6DA]">
                  Original family photograph (likeness preserved intact) • Written commercial consent &amp; high-res original <strong className="text-[#FFFFFF]">TO BE VERIFIED</strong> before public launch.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 mb-4">
                <img
                  src="/dogandponyshow-assets/uncle-tonys-owl-crest-3d.jpg"
                  alt="Uncle Tony's Heritage Chef Owl Crest"
                  className="h-12 w-12 rounded-xl object-cover border border-[#D5DCE2]/55"
                />
                <div className="text-xs font-bold uppercase tracking-[0.26em] text-[#D5DCE2]">
                  Our Family Heritage
                </div>
              </div>
              <h2 className="font-editorial text-3d-white text-3xl sm:text-5xl font-bold leading-tight mb-6">
                It started with <span className="text-silver-foil">Uncle Tony.</span>
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-[#E4ECF5] mb-4">
                Uncle Tony traveled between Texas and New York just to bring back his favorite authentic Chinese shrimp egg rolls. That real family tradition proved something unmistakable: people don’t want generic imitations — they want the true flavors of home.
              </p>
              <p className="text-base leading-relaxed text-[#B8C6DA] mb-7">
                Our promise is not that every dish can travel. Our promise is that every dish is tested honestly, safely, and with deep respect for the family name on the box.
              </p>

              <div className="luxury-card-royal rounded-2xl p-6 flex gap-4 items-start">
                <ShieldCheck className="h-6 w-6 text-[#FFFFFF] shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed text-[#F2F6FA]">
                  <strong className="text-[#FFFFFF]">Non-Negotiable Food-Safety Standard:</strong> Freeze-drying is{" "}
                  <strong>NOT</strong> a pathogen kill step. Every product requires a validated upstream cook/kill step, qualified human reviewer approval, and licensed FDA/USDA commercial production before any shelf-life claim or commercial sale.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW WISE WORKS */}
      <section className="relative z-10 border-t border-[#A5ACAF]/20 py-20 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-bold uppercase tracking-[0.26em] text-[#A5ACAF] mb-3">
              Built Around Real Cravings
            </div>
            <h2 className="font-editorial text-3d-white text-3xl sm:text-5xl font-bold leading-tight">
              Ask for it. <span className="text-silver-foil">We test it properly.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: "01",
                icon: Compass,
                title: "Request Your Hometown Dish",
                body: "Submit the restaurant, signature dish, and destination state. Demand is deduplicated transparently — a request is never a paid order.",
              },
              {
                num: "02",
                icon: Sparkles,
                title: "WISE Feasibility & Flavor Lab",
                body: "We test Frozen, Cook-at-Home, Freeze-Dried, or Refrigerated methods with licensed processors and qualified food-safety reviewers.",
              },
              {
                num: "03",
                icon: CheckCircle2,
                title: "Verified Launch & WISE TRACK",
                body: "Only dishes with facility, regulatory, and sensory sign-offs unlock checkout — backed by source-stamped tracking milestones.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="luxury-card group rounded-3xl p-7 sm:p-8 transition-transform duration-200 hover:-translate-y-1 hover:border-[#FFFFFF]/65"
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#003594] to-[#041E42] border border-[#D5DCE2]/65 font-editorial text-base font-bold text-[#FFFFFF]">
                    {step.num}
                  </span>
                  <step.icon className="h-5 w-5 text-[#D5DCE2] group-hover:text-[#FFFFFF]" />
                </div>
                <h3 className="font-editorial text-2xl font-bold text-[#FFFFFF] mb-3">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#C8D4E4]">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
