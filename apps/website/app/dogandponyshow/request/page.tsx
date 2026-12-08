"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CUSTOMER_LABEL_MAP, type DishRequest } from "@/lib/dogandponyshow/domain";

function RequestContent() {
  const searchParams = useSearchParams();
  const [requests, setRequests] = useState<DishRequest[]>([]);
  const [restaurantName, setRestaurantName] = useState("");
  const [hometownCity, setHometownCity] = useState("Long Island, NY");
  const [dishName, setDishName] = useState(searchParams.get("dish") || "");
  const [destinationState, setDestinationState] = useState("TX");
  const [customerName, setCustomerName] = useState("");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadRequests() {
    const res = await fetch("/api/dogandponyshow/requests");
    const data = await res.json();
    setRequests(data.requests || []);
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/dogandponyshow/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantName,
          hometownCity,
          dishName,
          destinationState,
          customerName,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error}`);
      } else {
        setFeedback(data.message);
        setRestaurantName("");
        setDishName("");
        setReason("");
        await loadRequests();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
        Customer Demand Intake &amp; Live Status
      </div>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7] mb-3">
        Tell us what you miss from home.
      </h1>
      <p className="max-w-2xl text-sm sm:text-base text-[#B8B2AA] mb-10">
        Every request persists to our local demo store, deduplicates existing demand clusters, and creates a private restaurant prospect. Submitting a request does NOT charge you or guarantee restaurant participation.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={onSubmit}
          className="lg:col-span-6 rounded-2xl border border-[#C4A36B]/50 bg-[#151B26] p-6 sm:p-7 space-y-4"
        >
          <h2 className="font-editorial text-2xl font-bold text-[#F5F0E7]">
            Submit a Hometown Dish Request
          </h2>

          <div>
            <label htmlFor="restaurantName" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
              Hometown Restaurant Name *
            </label>
            <input
              id="restaurantName"
              required
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              placeholder="e.g., Golden Dragon Takeout"
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm text-[#F5F0E7]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hometownCity" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
                Hometown City / State
              </label>
              <input
                id="hometownCity"
                value={hometownCity}
                onChange={(e) => setHometownCity(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm text-[#F5F0E7]"
              />
            </div>
            <div>
              <label htmlFor="destinationState" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
                Your Destination State *
              </label>
              <input
                id="destinationState"
                required
                maxLength={2}
                value={destinationState}
                onChange={(e) => setDestinationState(e.target.value.toUpperCase())}
                placeholder="TX"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm text-[#F5F0E7]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dishName" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
              Specific Signature Dish *
            </label>
            <input
              id="dishName"
              required
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="e.g., Pork & Cabbage NY Chinese Egg Rolls"
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm text-[#F5F0E7]"
            />
          </div>

          <div>
            <label htmlFor="customerName" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
              Your Name
            </label>
            <input
              id="customerName"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Optional"
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0B0E13] px-4 text-sm text-[#F5F0E7]"
            />
          </div>

          <div>
            <label htmlFor="reason" className="block text-xs font-semibold text-[#F5F0E7] mb-1.5">
              Why This Dish Matters (Optional)
            </label>
            <textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Share the memory or craving behind this request..."
              className="w-full rounded-xl border border-white/15 bg-[#0B0E13] p-3.5 text-sm text-[#F5F0E7]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-full bg-[#C4A36B] text-sm font-bold text-[#14110C] hover:bg-[#E6C994] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Recording Request..." : "Submit Dish Request (No Charge)"}
          </button>

          {feedback && (
            <div
              role="status"
              className="rounded-xl border border-[#68C1A4] bg-[#68C1A4]/15 p-3.5 text-xs text-[#D9F7ED]"
            >
              {feedback}
            </div>
          )}
        </form>

        {/* Live Request Status Feed */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#F5F0E7]">
            Live Demand Queue ({requests.length})
          </h2>
          {requests.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-white/15 bg-[#151B26] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#C4A36B]">
                    {r.id} • {r.hometownCity} → {r.destinationState}
                  </div>
                  <h3 className="font-editorial text-lg font-bold text-[#F5F0E7] mt-0.5">
                    {r.dishName}
                  </h3>
                  <div className="text-xs text-[#B8B2AA]">{r.restaurantName}</div>
                </div>
                <span className="rounded-full border border-[#C4A36B] bg-[#C4A36B]/15 px-3 py-1 text-[11px] font-bold text-[#E6C994] shrink-0">
                  {CUSTOMER_LABEL_MAP[r.state]}
                </span>
              </div>
              {r.reason && (
                <p className="mt-3 text-xs text-[#D2CCC2] italic">&ldquo;{r.reason}&rdquo;</p>
              )}
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#B8B2AA]">
                <span>Aggregated Demand: <strong className="text-[#F5F0E7]">{r.demandCount}</strong></span>
                <span>Internal State: <code className="text-[#E6C994]">{r.state}</code></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function RequestPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#B8B2AA]">Loading request intake...</div>}>
      <RequestContent />
    </Suspense>
  );
}
