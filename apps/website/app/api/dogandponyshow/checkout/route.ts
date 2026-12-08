import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/dogandponyshow/store";
import { validateCheckoutEligibility } from "@/lib/dogandponyshow/domain";

export async function POST(req: Request) {
  const body = (await req.json()) as { candidateId?: string; destinationState?: string };
  const db = readDb();
  const cand = db.candidates.find((c) => c.id === body.candidateId);
  if (!cand) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  const check = validateCheckoutEligibility(cand, body.destinationState || "TX");
  db.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: "Customer Checkout Gate",
    role: "CUSTOMER",
    action: "CHECKOUT_ATTEMPT",
    entityType: "ProductCandidate",
    entityId: cand.id,
    reason: check.ok ? "Demo checkout gate passed (no live payment)." : check.error || "Blocked",
    outcome: check.ok ? "ALLOWED" : "REJECTED",
  });
  writeDb(db);

  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 403 });
  }
  return NextResponse.json({
    ok: true,
    message: "Demo eligibility passed. Live payment processing is disabled until commercial launch.",
  });
}
