import fs from "node:fs";
import path from "node:path";
import type {
  AuditEvent,
  DemoShipment,
  DishRequest,
  ProductCandidate,
} from "./domain";

export interface AppDatabase {
  requests: DishRequest[];
  candidates: ProductCandidate[];
  shipments: DemoShipment[];
  auditLog: AuditEvent[];
}

const DATA_PATH = path.join(process.cwd(), "data", "dogandponyshow-demo-db.json");

const INITIAL_SEED: AppDatabase = {
  requests: [
    {
      id: "REQ-1001",
      restaurantName: "Hometown Long Island Chinese Kitchen (Requested Prospect)",
      hometownCity: "Long Island, NY",
      dishName: "Signature NY-Style Shrimp Egg Rolls",
      destinationState: "TX",
      customerName: "Uncle Tony (Origin Story Seed)",
      reason: "Traveling between Texas and New York for authentic crispy NY shrimp egg rolls.",
      state: "TRIAL_PENDING",
      demandCount: 14,
      createdAt: "2026-11-21T14:00:00Z",
      updatedAt: "2026-12-08T10:00:00Z",
      isDemo: true,
    },
    {
      id: "REQ-1002",
      restaurantName: "Bronx Corner Deli (Unverified Prospect)",
      hometownCity: "Bronx, NY",
      dishName: "Classic Chopped Cheese Kit",
      destinationState: "TX",
      customerName: "Demo Waitlist Member",
      reason: "Cannot find the same roll and seasoning in Austin.",
      state: "RESEARCHING",
      demandCount: 5,
      createdAt: "2026-12-01T16:30:00Z",
      updatedAt: "2026-12-06T09:15:00Z",
      isDemo: true,
    },
  ],
  candidates: [
    {
      id: "PILOT-01",
      restaurantName: "Uncle Tony's Heritage Pilot Kitchen (Pre-Launch)",
      hometown: "Long Island, NY",
      dishName: "Signature NY-Style Shrimp Egg Rolls",
      method: "FROZEN",
      state: "EXPERT_REVIEW",
      isDemoSeeded: true,
      eligibleStates: ["TX", "NY"],
      inventoryCount: 0,
      priceCents: null,
      allergens: ["Crustacean Shellfish (Shrimp)", "Wheat", "Soy", "Egg", "Sesame (TO BE VERIFIED)"],
      prepInstruction: "Air-fry or bake from frozen — exact temperature & time TO BE VALIDATED.",
      notes: "Lead pilot hypothesis. Shrimp formulation requires FDA Seafood HACCP (21 CFR Part 123) & licensed commercial facility review before interstate sale.",
    },
    {
      id: "PILOT-02",
      restaurantName: "Uncle Tony's Heritage Pilot Kitchen (Pre-Launch)",
      hometown: "New York, NY",
      dishName: "Signature Dipping Sauces (Duck & Hot Mustard)",
      method: "COOK_AT_HOME",
      state: "TRIAL_PENDING",
      isDemoSeeded: true,
      eligibleStates: ["TX", "NY"],
      inventoryCount: 0,
      priceCents: null,
      allergens: ["Soy", "Wheat", "Mustard (TO BE VERIFIED)"],
      prepInstruction: "Portion-packed companion sauces — pH / Process Authority validation pending.",
      notes: "Paired with Pilot-01 egg rolls.",
    },
    {
      id: "PILOT-03",
      restaurantName: "WISE Flavor Lab Demo Candidate (Seeded)",
      hometown: "Queens, NY",
      dishName: "Hometown Savory Broth & Soup Base (Demo Freeze-Dry)",
      method: "FREEZE_DRIED",
      state: "EXPERT_REVIEW",
      isDemoSeeded: true,
      eligibleStates: ["TX", "NY", "NJ", "FL"],
      inventoryCount: 15,
      priceCents: null,
      allergens: ["Soy", "Sesame (TO BE VERIFIED)"],
      prepInstruction: "Add 8 oz boiling water, stir, steep 3 minutes (TO BE VALIDATED).",
      notes: "Freeze-drying is NOT a pathogen kill step — requires upstream thermal kill step & water activity (aw) lab verification.",
    },
  ],
  shipments: [
    {
      trackingId: "WISE-DEMO-8842",
      dishName: "DEMO SHIPMENT — Pilot Sensory Sample Box (Not a Live Order)",
      origin: "Long Island, NY",
      destination: "Houston, TX",
      method: "FROZEN",
      hasException: true,
      exceptionReason:
        "DEMO WEATHER EXCEPTION: Carrier hub delay in Memphis (+4 hrs). Thermal monitoring check flagged for quality review — no fake on-time status shown.",
      emailUpdates: true,
      smsOptIn: false,
      events: [
        {
          id: "EVT-1",
          state: "CONFIRMED",
          source: "WISE Order Core (Demo)",
          actor: "System",
          timestamp: "2026-12-06 09:10 EST",
          certainty: "CONFIRMED",
          note: "Pilot evaluation sample logged.",
        },
        {
          id: "EVT-2",
          state: "AT_FULFILLMENT",
          source: "WISE Partner Facility (Demo)",
          actor: "QA Lead",
          timestamp: "2026-12-06 14:25 EST",
          certainty: "CONFIRMED",
          note: "Lot #DEMO-1206 inspected; insulated liner + dry ice packed.",
        },
        {
          id: "EVT-3",
          state: "HANDED_TO_CARRIER",
          source: "Carrier Scan Adapter (Demo)",
          actor: "UPS Cold-Chain",
          timestamp: "2026-12-06 18:40 EST",
          certainty: "CONFIRMED",
          note: "Origin facility departure scan confirmed.",
        },
        {
          id: "EVT-4",
          state: "EXCEPTION",
          source: "Carrier Webhook (Demo)",
          actor: "Carrier Hub",
          timestamp: "2026-12-07 06:12 CST",
          certainty: "CONFIRMED",
          note: "Weather hold at regional hub; customer notified transparently.",
        },
      ],
    },
  ],
  auditLog: [
    {
      id: "AUD-001",
      timestamp: "2026-12-08T10:00:00Z",
      actor: "WISE Menu Analyst (AI)",
      role: "AI_MENU_ANALYST",
      action: "PROPOSE_CANDIDATE",
      entityType: "ProductCandidate",
      entityId: "PILOT-01",
      reason: "Proposed Flash-Frozen trial for NY egg rolls; flagged USDA FSIS meat review required.",
      outcome: "ALLOWED",
    },
  ],
};

export function readDb(): AppDatabase {
  try {
    if (!fs.existsSync(DATA_PATH)) {
      fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
      fs.writeFileSync(DATA_PATH, JSON.stringify(INITIAL_SEED, null, 2), "utf-8");
      return structuredClone(INITIAL_SEED);
    }
    const raw = fs.readFileSync(DATA_PATH, "utf-8");
    return JSON.parse(raw) as AppDatabase;
  } catch {
    return structuredClone(INITIAL_SEED);
  }
}

export function writeDb(db: AppDatabase): void {
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(db, null, 2), "utf-8");
}
