"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2, Lock } from "lucide-react";
import type { ProductCandidate, PreservationMethod } from "@/lib/dogandponyshow/domain";
import { CUSTOMER_LABEL_MAP } from "@/lib/dogandponyshow/domain";

export default function BrowsePage() {
  const [candidates, setCandidates] = useState<ProductCandidate[]>([]);
  const [filter, setFilter] = useState<"ALL" | PreservationMethod>("ALL");
  const [destination, setDestination] = useState("TX");
  const [checkoutMsg, setCheckoutMsg] = useState<Record<string, { ok: boolean; text: string }>>({});

  useEffect(() => {
    fetch("/api/dogandponyshow/candidates")
      .then((r) => r.json())
      .then((d) => setCandidates(d.candidates || []));
  }, []);

  const visible =
    filter === "ALL" ? candidates : candidates.filter((c) => c.method === filter);

  async function tryCheckout(id: string) {
    const res = await fetch("/api/dogandponyshow/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateId: id, destinationState: destination }),
    });
    const data = await res.json();
    setCheckoutMsg((prev) => ({
      ...prev,
      [id]: { ok: res.ok, text: res.ok ? data.message : data.error },
    }));
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
            Discovery &amp; Feasibility Queue (Seeded Demo)
          </div>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7]">
            Browse dishes &amp; verification status.
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#B8B2AA]">
            Only dishes that clear Flavor Lab food-safety, facility, and route-eligibility gates can unlock checkout. Test the server-side checkout gate on any card below.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#151B26] px-4 py-2.5">
          <label htmlFor="destSelect" className="text-xs font-semibold text-[#B8B2AA]">
            Destination:
          </label>
          <select
            id="destSelect"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="bg-transparent text-sm font-bold text-[#E6C994] focus:outline-none"
          >
            <option value="TX" className="bg-[#151B26]">Texas (TX)</option>
            <option value="NY" className="bg-[#151B26]">New York (NY)</option>
            <option value="CA" className="bg-[#151B26]">California (CA)</option>
          </select>
        </div>
      </div>

      {/* Method Filters */}
      <div className="flex flex-wrap gap-2.5 mb-8">
        {(["ALL", "FROZEN", "COOK_AT_HOME", "FREEZE_DRIED", "REFRIGERATED"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setFilter(m)}
            className={`min-h-[44px] rounded-full px-4 text-xs font-bold tracking-wider uppercase border transition-colors ${
              filter === m
                ? "bg-[#C4A36B] border-[#C4A36B] text-[#14110C]"
                : "border-white/15 text-[#D5D0C8] hover:border-[#C4A36B]"
            }`}
          >
            {m.replaceAll("_", " ")}
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visible.map((c) => {
          const isApproved = c.state === "APPROVED";
          const msg = checkoutMsg[c.id];
          return (
            <article
              key={c.id}
              className="flex flex-col rounded-2xl border border-white/15 bg-[#151B26] p-6"
            >
              <div className="mb-4 rounded-xl border border-[#C4A36B]/30 bg-gradient-to-br from-[#26181C] via-[#4D1B25] to-[#121824] p-4 min-h-[120px] flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-widest text-[#E6C994]">
                    {c.id} • {c.method.replaceAll("_", " ")}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      isApproved
                        ? "bg-[#68C1A4]/20 text-[#68C1A4] border border-[#68C1A4]"
                        : "bg-[#C4A36B]/20 text-[#E6C994] border border-[#C4A36B]"
                    }`}
                  >
                    {CUSTOMER_LABEL_MAP[c.state]} ({c.state})
                  </span>
                </div>
                <p className="text-[11px] text-[#E5DED4]">
                  Real product photography pending pilot approval. No AI food stand-ins displayed.
                </p>
              </div>

              <h2 className="font-editorial text-xl font-bold text-[#F5F0E7]">{c.dishName}</h2>
              <div className="text-xs text-[#C4A36B] mt-1 mb-3">
                {c.restaurantName} • {c.hometown}
              </div>
              <p className="text-sm text-[#B8B2AA] mb-4 flex-1">{c.notes}</p>

              <div className="space-y-1.5 border-t border-white/10 pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#B8B2AA]">Price</span>
                  <strong className="text-[#F5F0E7]">
                    {c.priceCents ? `$${(c.priceCents / 100).toFixed(2)}` : "TO BE VERIFIED"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B8B2AA]">Allergens</span>
                  <strong className="text-[#F5F0E7] text-right">{c.allergens.join(", ")}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#B8B2AA]">Prep</span>
                  <strong className="text-[#F5F0E7] text-right max-w-[65%]">{c.prepInstruction}</strong>
                </div>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => tryCheckout(c.id)}
                  className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
                    isApproved
                      ? "bg-[#68C1A4] text-[#0B0E13] hover:opacity-90"
                      : "bg-white/10 text-[#F5F0E7] border border-white/20 hover:border-[#C4A36B]"
                  }`}
                >
                  {isApproved ? <CheckCircle2 className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                  {isApproved ? "Test Checkout Gate" : "Checkout Gated"}
                </button>
                <Link
                  href={`/dogandponyshow/request?dish=${encodeURIComponent(c.dishName)}`}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full border border-[#C4A36B]/60 px-4 text-xs font-bold text-[#E6C994] hover:bg-[#C4A36B] hover:text-[#14110C]"
                >
                  Follow
                </Link>
              </div>

              {msg && (
                <div
                  className={`mt-3 rounded-xl p-3 text-xs flex items-start gap-2 ${
                    msg.ok
                      ? "bg-[#68C1A4]/15 border border-[#68C1A4] text-[#D7F7EC]"
                      : "bg-[#651E2B]/50 border border-[#F08785] text-[#FFD7D6]"
                  }`}
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{msg.text}</span>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
