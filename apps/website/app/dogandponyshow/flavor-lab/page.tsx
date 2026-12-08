"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck, Bot } from "lucide-react";
import type { ProductCandidate, ActorRole, FeasibilityState } from "@/lib/dogandponyshow/domain";

export default function FlavorLabPage() {
  const [candidates, setCandidates] = useState<ProductCandidate[]>([]);
  const [alert, setAlert] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    const res = await fetch("/api/dogandponyshow/candidates");
    const data = await res.json();
    setCandidates(data.candidates || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function triggerTransition(params: {
    id: string;
    nextState: FeasibilityState;
    role: ActorRole;
    actor: string;
    safetyEvidenceRef?: string;
    facilityLicenseRef?: string;
    reason: string;
  }) {
    setAlert(null);
    const res = await fetch("/api/dogandponyshow/candidates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ ok: false, text: `SERVER REJECTED (${res.status}): ${data.error}` });
    } else {
      setAlert({
        ok: true,
        text: `ALLOWED: ${params.id} moved to ${data.candidate.state} by ${params.actor} (logged to AuditEvent).`,
      });
      await load();
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
        WISE Menu Intelligence &amp; Flavor Lab
      </div>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7] mb-3">
        Qualified human approval gates.
      </h1>
      <p className="max-w-3xl text-sm sm:text-base text-[#B8B2AA] mb-8">
        Server-enforced rule: AI agents (<code className="text-[#E6C994]">AI_MENU_ANALYST</code>) can propose candidates but are{" "}
        <strong>hard-blocked (HTTP 403)</strong> from approving products. Only a qualified{" "}
        <code className="text-[#68C1A4]">FLAVOR_LAB_REVIEWER</code> with safety evidence and facility license references can set{" "}
        <code>APPROVED</code>.
      </p>

      {alert && (
        <div
          role="alert"
          className={`mb-6 rounded-2xl p-4 text-sm flex items-start gap-3 ${
            alert.ok
              ? "border border-[#68C1A4] bg-[#68C1A4]/15 text-[#D9F7ED]"
              : "border border-[#F08785] bg-[#651E2B]/50 text-[#FFD7D6]"
          }`}
        >
          {alert.ok ? <ShieldCheck className="h-5 w-5 shrink-0" /> : <ShieldAlert className="h-5 w-5 shrink-0" />}
          <span>{alert.text}</span>
        </div>
      )}

      <div className="space-y-4">
        {candidates.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-white/15 bg-[#151B26] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-bold text-[#C4A36B]">{c.id}</span>
                <span className="rounded-full border border-[#C4A36B]/50 px-2.5 py-0.5 text-[10px] font-bold text-[#E6C994]">
                  {c.method}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#F5F0E7]">
                  STATE: {c.state}
                </span>
              </div>
              <h2 className="font-editorial text-xl font-bold text-[#F5F0E7]">{c.dishName}</h2>
              <p className="text-xs text-[#B8B2AA] mt-1">{c.notes}</p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              {c.state === "TRIAL_PENDING" && (
                <button
                  type="button"
                  onClick={() =>
                    triggerTransition({
                      id: c.id,
                      nextState: "EXPERT_REVIEW",
                      role: "PARTNER_MANAGER",
                      actor: "Partner Manager (Demo)",
                      reason: "Bench trial samples submitted to Flavor Lab.",
                    })
                  }
                  className="min-h-[44px] rounded-full border border-[#C4A36B] px-4 text-xs font-bold text-[#E6C994] hover:bg-[#C4A36B] hover:text-[#14110C]"
                >
                  Move to Expert Review
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  triggerTransition({
                    id: c.id,
                    nextState: "APPROVED",
                    role: "AI_MENU_ANALYST",
                    actor: "WISE Menu Analyst (AI)",
                    safetyEvidenceRef: "AI-GUESS-01",
                    facilityLicenseRef: "NONE",
                    reason: "AI attempted auto-approval (must be rejected).",
                  })
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#F08785] bg-[#651E2B]/40 px-4 text-xs font-bold text-[#FFD7D6] hover:bg-[#651E2B]"
              >
                <Bot className="h-4 w-4" /> Test AI Approve (Must Block)
              </button>

              {c.state === "EXPERT_REVIEW" && (
                <button
                  type="button"
                  onClick={() =>
                    triggerTransition({
                      id: c.id,
                      nextState: "APPROVED",
                      role: "FLAVOR_LAB_REVIEWER",
                      actor: "Dr. M. Chen, PCQI (Demo Reviewer)",
                      safetyEvidenceRef: "DEMO-KILLSTEP-AW-PASS-01",
                      facilityLicenseRef: "DEMO-USDA-NY20C-VERIFIED",
                      reason: "Qualified human review passed with lab & facility evidence.",
                    })
                  }
                  className="min-h-[44px] rounded-full bg-[#68C1A4] px-4 text-xs font-bold text-[#0B0E13] hover:opacity-90"
                >
                  Reviewer Approve (Demo Evidence)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
