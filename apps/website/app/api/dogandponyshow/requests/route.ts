import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/dogandponyshow/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ requests: db.requests });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    restaurantName?: string;
    hometownCity?: string;
    dishName?: string;
    destinationState?: string;
    customerName?: string;
    reason?: string;
  };

  if (!body.restaurantName?.trim() || !body.dishName?.trim() || !body.destinationState?.trim()) {
    return NextResponse.json(
      { error: "Restaurant name, dish name, and destination state are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const normRest = body.restaurantName.trim().toLowerCase();
  const normDish = body.dishName.trim().toLowerCase();

  // Deduplicate demand per PRODUCT_SPEC.md
  const existing = db.requests.find(
    (r) =>
      r.restaurantName.toLowerCase() === normRest &&
      r.dishName.toLowerCase() === normDish
  );

  const now = new Date().toISOString();

  if (existing) {
    existing.demandCount += 1;
    existing.updatedAt = now;
    db.auditLog.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: now,
      actor: body.customerName?.trim() || "Customer",
      role: "CUSTOMER",
      action: "DEDUPLICATE_DEMAND",
      entityType: "DishRequest",
      entityId: existing.id,
      reason: `Incremented demand cluster for ${existing.dishName} -> ${body.destinationState.toUpperCase()}`,
      outcome: "ALLOWED",
    });
    writeDb(db);
    return NextResponse.json({
      request: existing,
      deduplicated: true,
      message: "Request merged into existing demand cluster. No payment charged; not a confirmed order.",
    });
  }

  const newReq = {
    id: `REQ-${1000 + db.requests.length + 1}`,
    restaurantName: body.restaurantName.trim(),
    hometownCity: body.hometownCity?.trim() || "Unspecified",
    dishName: body.dishName.trim(),
    destinationState: body.destinationState.trim().toUpperCase(),
    customerName: body.customerName?.trim() || "Guest",
    reason: body.reason?.trim() || "",
    state: "REQUESTED" as const,
    demandCount: 1,
    createdAt: now,
    updatedAt: now,
    isDemo: true,
  };

  db.requests.unshift(newReq);
  db.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: now,
    actor: newReq.customerName,
    role: "CUSTOMER",
    action: "CREATE_DISH_REQUEST",
    entityType: "DishRequest",
    entityId: newReq.id,
    reason: `Requested ${newReq.dishName} from ${newReq.restaurantName} (${newReq.hometownCity} -> ${newReq.destinationState})`,
    outcome: "ALLOWED",
  });
  writeDb(db);

  return NextResponse.json(
    {
      request: newReq,
      deduplicated: false,
      message: "Request received and private prospect logged. No payment charged; availability is not guaranteed.",
    },
    { status: 201 }
  );
}
