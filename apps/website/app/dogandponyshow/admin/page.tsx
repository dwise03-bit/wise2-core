"use client";

import { useEffect, useState } from "react";
import type { AuditEvent } from "@/lib/dogandponyshow/domain";

interface AdminStats {
  totalRequests: number;
  totalDemandCount: number;
  candidatesInReview: number;
  approvedListings: number;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);

  useEffect(() => {
    fetch("/api/dogandponyshow/audit")
      .then((r) => r.json())
      .then((d) => {
        setStats(d.stats);
        setAuditLog(d.auditLog || []);
      });
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12">
      <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C4A36B] mb-2">
        Admin Operations Shell (Restrained View — Max 4 KPIs)
      </div>
      <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F5F0E7] mb-8">
        Operations &amp; Security Audit Log
      </h1>

      {/* Max 4 Overview Metrics per DESIGN_AND_ASSETS.md */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { label: "Dish Requests", val: stats?.totalRequests ?? "—" },
          { label: "Aggregated Demand", val: stats?.totalDemandCount ?? "—" },
          { label: "In Review / Trials", val: stats?.candidatesInReview ?? "—" },
          { label: "Approved Listings", val: stats?.approvedListings ?? "—" },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-white/15 bg-[#151B26] p-5">
            <div className="text-xs uppercase tracking-wider text-[#B8B2AA]">{k.label}</div>
            <div className="font-editorial text-3xl font-bold text-[#E6C994] mt-2 tabular-nums">
              {k.val}
            </div>
          </div>
        ))}
      </div>

      {/* Live Audit Log */}
      <div className="rounded-2xl border border-white/15 bg-[#151B26] overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <h2 className="font-editorial text-xl font-bold text-[#F5F0E7]">
            AuditEvent Ledger ({auditLog.length})
          </h2>
          <span className="text-xs text-[#B8B2AA]">Every state transition &amp; blocked attempt recorded</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#10151F] text-[#C4A36B] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Actor / Role</th>
                <th className="px-5 py-3">Entity</th>
                <th className="px-5 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {auditLog.map((ev) => (
                <tr key={ev.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        ev.outcome === "ALLOWED"
                          ? "bg-[#68C1A4]/20 text-[#68C1A4]"
                          : "bg-[#F08785]/20 text-[#F08785]"
                      }`}
                    >
                      {ev.outcome}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#F5F0E7]">{ev.action}</td>
                  <td className="px-5 py-3.5 text-[#D2CCC2]">
                    {ev.actor} <span className="text-[#B8B2AA]">({ev.role})</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#E6C994]">{ev.entityId}</td>
                  <td className="px-5 py-3.5 text-[#B8B2AA]">{ev.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
