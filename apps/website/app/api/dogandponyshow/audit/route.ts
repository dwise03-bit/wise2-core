import { NextResponse } from "next/server";
import { readDb } from "@/lib/dogandponyshow/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    auditLog: db.auditLog,
    stats: {
      totalRequests: db.requests.length,
      totalDemandCount: db.requests.reduce((acc, r) => acc + r.demandCount, 0),
      candidatesInReview: db.candidates.filter((c) => c.state !== "APPROVED").length,
      approvedListings: db.candidates.filter((c) => c.state === "APPROVED").length,
    },
  });
}
