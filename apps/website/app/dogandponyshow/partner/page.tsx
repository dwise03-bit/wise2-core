"use client";

import { useState } from "react";
import type { PreservationMethod } from "@/lib/dogandponyshow/domain";

export default function PartnerPage() {
  const [restaurantName, setRestaurantName] = useState("");
  const [hometown, setHometown] = useState("New York, NY");
  const [dishName, setDishName] = useState("");
  const [method, setMethod] = useState<PreservationMethod>("FROZEN");
  const [allergens, setAllergens] = useState("Wheat, Soy, Sesame");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/dogandponyshow/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantName, hometown, dishName, method, allergens, notes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(`Error: ${data.error}`);
    } else {
      setStatus(
        `Submitted ${data.candidate.id} (${data.candidate.dishName}) in state TRIAL_PENDING. It remains UNAPPROVED until qualified Flavor Lab & regulatory review.`
      );
      setDishName("");
      setNotes("");
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
        Restaurant Partner Onboarding (Demo Portal)
      </div>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7] mb-3">
        Your signature dishes. Safely nationwide.
      </h1>
      <p className="max-w-2xl text-sm sm:text-base text-[#B8B2AA] mb-10">
        Submit owner-verified bestsellers for WISE preservation feasibility trials. Menu uploads never publish directly to checkout — every dish clears food-safety, allergen, and facility review first.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={onSubmit}
          className="lg:col-span-7 rounded-2xl border border-[#C4A36B]/50 bg-[#151B26] p-6 sm:p-7 space-y-4"
        >
          <h2 className="font-editorial text-2xl font-bold text-[#F5F0E7]">
            Submit Bestseller Candidate for Trial
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pRest" className="block text-xs font-semibold mb-1.5">
                Restaurant / Kitchen Name *
              </label>
              <input
                id="pRest"
                required
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="e.g., Tony's Hometown Kitchen"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pHome" className="block text-xs font-semibold mb-1.5">
                Location
              </label>
              <input
                id="pHome"
                value={hometown}
                onChange={(e) => setHometown(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pDish" className="block text-xs font-semibold mb-1.5">
                Owner-Confirmed Bestseller Dish *
              </label>
              <input
                id="pDish"
                required
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="e.g., Crispy Pork & Cabbage Egg Rolls"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pMethod" className="block text-xs font-semibold mb-1.5">
                Proposed Trial Method
              </label>
              <select
                id="pMethod"
                value={method}
                onChange={(e) => setMethod(e.target.value as PreservationMethod)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm"
              >
                <option value="FROZEN">Frozen (Flash-Frozen / IQF)</option>
                <option value="COOK_AT_HOME">Cook-at-Home Kit</option>
                <option value="FREEZE_DRIED">Freeze-Dried (Lyophilized R&amp;D)</option>
                <option value="REFRIGERATED">Refrigerated (Short-Transit)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pAllergens" className="block text-xs font-semibold mb-1.5">
              Known Big-9 Allergens (Comma-Separated)
            </label>
            <input
              id="pAllergens"
              value={allergens}
              onChange={(e) => setAllergens(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pNotes" className="block text-xs font-semibold mb-1.5">
              Preparation / Packaging Notes
            </label>
            <textarea
              id="pNotes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Include meat/poultry % for USDA FSIS screening or reheat expectations..."
              className="w-full rounded-xl border border-white/15 bg-[#0B0E13] p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-full bg-[#C4A36B] text-sm font-bold text-[#14110C] hover:bg-[#E6C994]"
          >
            Submit Candidate for Flavor Lab Review
          </button>

          {status && (
            <div role="status" className="rounded-xl border border-[#68C1A4] bg-[#68C1A4]/15 p-3.5 text-xs text-[#D9F7ED]">
              {status}
            </div>
          )}
        </form>

        <aside className="lg:col-span-5 rounded-2xl border border-white/15 bg-[#151B26] p-6 space-y-4">
          <h3 className="font-editorial text-xl font-bold text-[#E6C994]">
            Partner Onboarding Gates
          </h3>
          <ol className="space-y-3 text-sm text-[#B8B2AA] list-decimal list-inside">
            <li><strong className="text-[#F5F0E7]">Identity &amp; Consent:</strong> Verified restaurant ownership and signed agreement.</li>
            <li><strong className="text-[#F5F0E7]">Menu &amp; Bestseller Spec:</strong> Upload PDF/CSV/manual recipes with allergen disclosure.</li>
            <li><strong className="text-[#F5F0E7]">WISE Feasibility Trials:</strong> Test taste, texture, rehydration, and transit stability.</li>
            <li><strong className="text-[#F5F0E7]">Regulatory &amp; Facility Sign-Off:</strong> Confirm USDA FSIS / FDA / NY 20-C / TX DSHS compliance.</li>
            <li><strong className="text-[#F5F0E7]">Approved Listing:</strong> Only approved routes and formats open for customer orders.</li>
          </ol>
        </aside>
      </div>
    </div>
  );
}
