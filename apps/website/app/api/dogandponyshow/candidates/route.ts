import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/dogandponyshow/store";
import {
  validateFeasibilityTransition,
  type ActorRole,
  type FeasibilityState,
  type PreservationMethod,
} from "@/lib/dogandponyshow/domain";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ candidates: db.candidates });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    restaurantName?: string;
    hometown?: string;
    dishName?: string;
    method?: PreservationMethod;
    allergens?: string;
    notes?: string;
  };

  if (!body.restaurantName?.trim() || !body.dishName?.trim()) {
    return NextResponse.json(
      { error: "Restaurant name and dish name are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const now = new Date().toISOString();
  const newCand = {
    id: `PILOT-${String(db.candidates.length + 1).padStart(2, "0")}`,
    restaurantName: body.restaurantName.trim(),
    hometown: body.hometown?.trim() || "NY / Regional",
    dishName: body.dishName.trim(),
    method: body.method || ("FROZEN" as PreservationMethod),
    state: "TRIAL_PENDING" as FeasibilityState,
    isDemoSeeded: true,
    eligibleStates: ["TX", "NY"],
    inventoryCount: 0,
    priceCents: null,
    allergens: body.allergens
      ? body.allergens.split(",").map((s) => s.trim()).filter(Boolean)
      : ["TO BE VERIFIED"],
    prepInstruction: "Pending Flavor Lab thermal & sensory trial.",
    notes: body.notes?.trim() || "Submitted via Partner Portal (unapproved until qualified review).",
  };

  db.candidates.unshift(newCand);
  db.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: now,
    actor: newCand.restaurantName,
    role: "RESTAURANT_OWNER",
    action: "SUBMIT_MENU_CANDIDATE",
    entityType: "ProductCandidate",
    entityId: newCand.id,
    reason: `Submitted ${newCand.dishName} (${newCand.method}) for trial; remains UNAPPROVED.`,
    outcome: "ALLOWED",
  });
  writeDb(db);

  return NextResponse.json({ candidate: newCand }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as {
    id?: string;
    nextState?: FeasibilityState;
    role?: ActorRole;
    actor?: string;
    safetyEvidenceRef?: string;
    facilityLicenseRef?: string;
    reason?: string;
  };

  if (!body.id || !body.nextState || !body.role) {
    return NextResponse.json(
      { error: "id, nextState, and role are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const cand = db.candidates.find((c) => c.id === body.id);
  if (!cand) {
    return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
  }

  const check = validateFeasibilityTransition({
    currentState: cand.state,
    nextState: body.nextState,
    role: body.role,
    safetyEvidenceRef: body.safetyEvidenceRef,
    facilityLicenseRef: body.facilityLicenseRef,
  });

  const now = new Date().toISOString();
  db.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: now,
    actor: body.actor || body.role,
    role: body.role,
    action: `TRANSITION_${cand.state}_TO_${body.nextState}`,
    entityType: "ProductCandidate",
    entityId: cand.id,
    reason: check.ok ? body.reason || "State updated" : check.error || "Rejected",
    outcome: check.ok ? "ALLOWED" : "REJECTED",
  });

  if (!check.ok) {
    writeDb(db);
    return NextResponse.json({ error: check.error }, { status: 403 });
  }

  cand.state = body.nextState;
  if (body.nextState === "APPROVED") {
    cand.safetyEvidenceRef = body.safetyEvidenceRef;
    cand.facilityLicenseRef = body.facilityLicenseRef;
    cand.regulatorySignoffBy = body.actor || "Qualified Flavor Lab Reviewer (Demo)";
  }
  writeDb(db);

  return NextResponse.json({ candidate: cand });
}
