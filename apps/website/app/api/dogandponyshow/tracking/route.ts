import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/dogandponyshow/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ shipments: db.shipments });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as {
    trackingId?: string;
    emailUpdates?: boolean;
    smsOptIn?: boolean;
  };
  const db = readDb();
  const ship = db.shipments.find((s) => s.trackingId === body.trackingId);
  if (!ship) {
    return NextResponse.json({ error: "Shipment not found." }, { status: 404 });
  }
  if (typeof body.emailUpdates === "boolean") ship.emailUpdates = body.emailUpdates;
  if (typeof body.smsOptIn === "boolean") ship.smsOptIn = body.smsOptIn;

  db.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: "Customer Preferences",
    role: "CUSTOMER",
    action: "UPDATE_CONSENT_PREFS",
    entityType: "DemoShipment",
    entityId: ship.trackingId,
    reason: `Email=${ship.emailUpdates}, Separate SMS Opt-In=${ship.smsOptIn}`,
    outcome: "ALLOWED",
  });
  writeDb(db);
  return NextResponse.json({ shipment: ship });
}
