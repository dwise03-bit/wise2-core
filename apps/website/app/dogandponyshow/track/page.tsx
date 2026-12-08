"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import type { DemoShipment } from "@/lib/dogandponyshow/domain";

export default function TrackPage() {
  const [shipments, setShipments] = useState<DemoShipment[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dogandponyshow/tracking")
      .then((r) => r.json())
      .then((d) => setShipments(d.shipments || []));
  }, []);

  async function togglePref(s: DemoShipment, field: "emailUpdates" | "smsOptIn") {
    const nextVal = !s[field];
    const res = await fetch("/api/dogandponyshow/tracking", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingId: s.trackingId, [field]: nextVal }),
    });
    const data = await res.json();
    if (res.ok) {
      setShipments((prev) =>
        prev.map((item) => (item.trackingId === s.trackingId ? data.shipment : item))
      );
      setSavedMsg(`Consent preference recorded in AuditEvent (${field} = ${nextVal}). No live messages sent in demo mode.`);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
        WISE TRACK • Source-Stamped Chain of Custody (Seeded Demo)
      </div>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7] mb-3">
        Know every verified step.
      </h1>
      <p className="max-w-2xl text-sm sm:text-base text-[#B8B2AA] mb-8">
        No fictional live driver map. Every event displays its verification source, timestamp, and honest exception alerts whenever cold-chain transit is delayed.
      </p>

      {shipments.map((s) => (
        <div key={s.trackingId} className="rounded-2xl border border-white/15 bg-[#151B26] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="text-xs font-bold tracking-widest text-[#C4A36B]">{s.trackingId}</div>
              <h2 className="font-editorial text-2xl font-bold text-[#F5F0E7] mt-1">{s.dishName}</h2>
              <div className="text-xs text-[#B8B2AA] mt-1">
                Route: {s.origin} → {s.destination} • Format: {s.method}
              </div>
            </div>
            <span className="rounded-full border border-[#F08785] bg-[#651E2B]/60 px-3.5 py-1.5 text-xs font-bold text-[#FFD7D6]">
              STATUS: EXCEPTION FLAGGED
            </span>
          </div>

          {s.hasException && (
            <div className="rounded-xl border border-[#F08785] bg-[#651E2B]/40 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#F08785] shrink-0 mt-0.5" />
              <div className="text-sm text-[#F5F0E7]">{s.exceptionReason}</div>
            </div>
          )}

          {/* Timeline */}
          <ol className="space-y-4">
            {s.events.map((ev) => (
              <li
                key={ev.id}
                className="rounded-xl border border-white/10 bg-[#0B0E13] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {ev.state === "EXCEPTION" ? (
                    <AlertTriangle className="h-5 w-5 text-[#F08785] shrink-0 mt-0.5" />
                  ) : ev.certainty === "CONFIRMED" ? (
                    <CheckCircle2 className="h-5 w-5 text-[#68C1A4] shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="h-5 w-5 text-[#C4A36B] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-[#F5F0E7]">{ev.state.replaceAll("_", " ")}</div>
                    <div className="text-xs text-[#B8B2AA]">{ev.note}</div>
                    <div className="text-[11px] text-[#C4A36B] mt-1">
                      Source: {ev.source} • Actor: {ev.actor}
                    </div>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs font-mono text-[#F5F0E7]">{ev.timestamp}</div>
                  <span className="inline-block mt-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#68C1A4]">
                    {ev.certainty}
                  </span>
                </div>
              </li>
            ))}
          </ol>

          {/* Explicit Separate Consent Controls */}
          <div className="border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => togglePref(s, "emailUpdates")}
                className="min-h-[44px] rounded-full border border-white/20 px-4 text-xs font-bold text-[#F5F0E7] hover:border-[#C4A36B]"
              >
                Transactional Email: {s.emailUpdates ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => togglePref(s, "smsOptIn")}
                className="min-h-[44px] rounded-full border border-white/20 px-4 text-xs font-bold text-[#F5F0E7] hover:border-[#C4A36B]"
              >
                Separate SMS Opt-In: {s.smsOptIn ? "OPTED IN" : "OPTED OUT"}
              </button>
            </div>
            <span className="text-xs text-[#B8B2AA]">SMS requires explicit separate opt-in &amp; revocation log.</span>
          </div>
          {savedMsg && <div className="text-xs text-[#68C1A4]">{savedMsg}</div>}
        </div>
      ))}
    </div>
  );
}
