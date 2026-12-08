"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const PRIMARY_NAV = [
  { href: "/dogandponyshow", label: "Home" },
  { href: "/dogandponyshow/browse", label: "Browse" },
  { href: "/dogandponyshow/request", label: "Request a Dish" },
  { href: "/dogandponyshow/track", label: "WISE TRACK" },
  { href: "/dogandponyshow/partner", label: "For Restaurants" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#A5ACAF]/30 bg-[#041E42]/92 backdrop-blur-xl shadow-[0_10px_30px_rgba(2,10,24,0.65)]">
      <div className="mx-auto flex min-h-[86px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/dogandponyshow" className="group flex items-center gap-3.5 min-h-[44px]">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#D5DCE2]/55 bg-[#031024] p-0.5 shadow-[0_4px_16px_rgba(0,53,148,0.5)] transition-transform duration-200 group-hover:scale-105">
            <img
              src="/dogandponyshow-assets/uncle-tonys-owl-crest-3d.jpg"
              alt="Uncle Tony's Heritage Chef Owl Crest"
              className="h-full w-full rounded-lg object-cover"
            />
          </div>
          <div>
            <span className="font-editorial text-3d-white block text-xl font-bold tracking-wide leading-none">
              UNCLE TONY’S
            </span>
            <span className="text-pop-shadow mt-1 block text-[10px] font-bold tracking-[0.28em] text-[#D5DCE2] uppercase">
              FREEZE DRY WISE™
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-[44px] inline-flex items-center text-sm font-semibold tracking-wide transition-colors border-b-2 ${
                  active
                    ? "text-[#FFFFFF] border-[#D5DCE2]"
                    : "text-[#B8C6DA] border-transparent hover:text-[#FFFFFF]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/dogandponyshow/request"
            className="btn-silver-luxury hidden sm:inline-flex min-h-[44px] items-center justify-center rounded-full px-6 py-2.5 text-sm font-bold tracking-wide"
          >
            Request Favorite
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D5DCE2]/40 bg-[#072652] text-[#FFFFFF]"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#A5ACAF]/25 bg-[#041E42] px-5 py-4 flex flex-col gap-1"
        >
          {PRIMARY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`min-h-[44px] flex items-center border-b border-white/10 text-sm font-semibold ${
                pathname === item.href ? "text-[#FFFFFF]" : "text-[#C7D3E3]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 flex gap-4 text-xs text-[#B8C4D4]">
            <Link href="/dogandponyshow/flavor-lab" onClick={() => setOpen(false)} className="underline hover:text-white">
              Flavor Lab
            </Link>
            <Link href="/dogandponyshow/admin" onClick={() => setOpen(false)} className="underline hover:text-white">
              Admin Ops
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
