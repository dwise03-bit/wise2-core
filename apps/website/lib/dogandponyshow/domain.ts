export type FeasibilityState =
  | "REQUESTED"
  | "RESEARCHING"
  | "PARTNER_CONTACTED"
  | "PARTNER_INTERESTED"
  | "TRIAL_PENDING"
  | "EXPERT_REVIEW"
  | "APPROVED"
  | "UNAVAILABLE"
  | "REQUIRES_ALTERNATIVE"
  | "TRIAL_FAILED";

export type CustomerStatusLabel =
  | "Received"
  | "Researching"
  | "Contacting Restaurant"
  | "Testing"
  | "Available"
  | "Alternative Available"
  | "Not Possible Yet";

export type PreservationMethod =
  | "FROZEN"
  | "COOK_AT_HOME"
  | "FREEZE_DRIED"
  | "REFRIGERATED";

export type ActorRole =
  | "CUSTOMER"
  | "RESTAURANT_OWNER"
  | "AI_SCOUT"
  | "AI_MENU_ANALYST"
  | "PARTNER_MANAGER"
  | "FLAVOR_LAB_REVIEWER"
  | "ADMIN";

export type TrackingState =
  | "CONFIRMED"
  | "RESTAURANT_PREPARING"
  | "COURIER_ASSIGNED"
  | "PICKED_UP"
  | "AT_FULFILLMENT"
  | "PACKAGED"
  | "HANDED_TO_CARRIER"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "EXCEPTION";

export interface DishRequest {
  id: string;
  restaurantName: string;
  hometownCity: string;
  dishName: string;
  destinationState: string;
  customerName: string;
  reason?: string;
  state: FeasibilityState;
  demandCount: number;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface ProductCandidate {
  id: string;
  restaurantName: string;
  hometown: string;
  dishName: string;
  method: PreservationMethod;
  state: FeasibilityState;
  isDemoSeeded: boolean;
  eligibleStates: string[];
  inventoryCount: number;
  priceCents: number | null; // null = TO BE VERIFIED
  allergens: string[];
  prepInstruction: string;
  safetyEvidenceRef?: string;
  facilityLicenseRef?: string;
  regulatorySignoffBy?: string;
  notes: string;
}

export interface TrackingEvent {
  id: string;
  state: TrackingState;
  source: string;
  actor: string;
  timestamp: string;
  certainty: "CONFIRMED" | "ESTIMATED";
  note: string;
}

export interface DemoShipment {
  trackingId: string;
  dishName: string;
  origin: string;
  destination: string;
  method: PreservationMethod;
  hasException: boolean;
  exceptionReason?: string;
  emailUpdates: boolean;
  smsOptIn: boolean;
  events: TrackingEvent[];
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: ActorRole;
  action: string;
  entityType: string;
  entityId: string;
  reason: string;
  outcome: "ALLOWED" | "REJECTED";
}

export const CUSTOMER_LABEL_MAP: Record<FeasibilityState, CustomerStatusLabel> = {
  REQUESTED: "Received",
  RESEARCHING: "Researching",
  PARTNER_CONTACTED: "Contacting Restaurant",
  PARTNER_INTERESTED: "Contacting Restaurant",
  TRIAL_PENDING: "Testing",
  EXPERT_REVIEW: "Testing",
  APPROVED: "Available",
  REQUIRES_ALTERNATIVE: "Alternative Available",
  TRIAL_FAILED: "Not Possible Yet",
  UNAVAILABLE: "Not Possible Yet",
};

const ALLOWED_TRANSITIONS: Record<FeasibilityState, FeasibilityState[]> = {
  REQUESTED: ["RESEARCHING", "UNAVAILABLE"],
  RESEARCHING: ["PARTNER_CONTACTED", "UNAVAILABLE"],
  PARTNER_CONTACTED: ["PARTNER_INTERESTED", "UNAVAILABLE"],
  PARTNER_INTERESTED: ["TRIAL_PENDING", "UNAVAILABLE"],
  TRIAL_PENDING: ["EXPERT_REVIEW", "TRIAL_FAILED", "REQUIRES_ALTERNATIVE"],
  EXPERT_REVIEW: ["APPROVED", "TRIAL_FAILED", "REQUIRES_ALTERNATIVE", "UNAVAILABLE"],
  APPROVED: ["REQUIRES_ALTERNATIVE", "UNAVAILABLE"],
  REQUIRES_ALTERNATIVE: ["TRIAL_PENDING", "UNAVAILABLE"],
  TRIAL_FAILED: ["TRIAL_PENDING", "REQUIRES_ALTERNATIVE", "UNAVAILABLE"],
  UNAVAILABLE: ["RESEARCHING"],
};

export interface TransitionCheckResult {
  ok: boolean;
  error?: string;
}

/**
 * Enforces canonical feasibility state machine & role permissions server-side.
 * AI roles can NEVER grant APPROVED. Only FLAVOR_LAB_REVIEWER with safety & facility evidence can approve.
 */
export function validateFeasibilityTransition(params: {
  currentState: FeasibilityState;
  nextState: FeasibilityState;
  role: ActorRole;
  safetyEvidenceRef?: string;
  facilityLicenseRef?: string;
}): TransitionCheckResult {
  const { currentState, nextState, role, safetyEvidenceRef, facilityLicenseRef } = params;

  if (nextState === "APPROVED") {
    if (role !== "FLAVOR_LAB_REVIEWER") {
      return {
        ok: false,
        error: `FORBIDDEN: Role '${role}' cannot approve products. Only a qualified FLAVOR_LAB_REVIEWER can set APPROVED.`,
      };
    }
    if (!safetyEvidenceRef?.trim() || !facilityLicenseRef?.trim()) {
      return {
        ok: false,
        error: "BLOCKED: Approval requires both verified food-safety evidence and active facility/regulatory license references.",
      };
    }
  }

  const allowed = ALLOWED_TRANSITIONS[currentState] ?? [];
  if (!allowed.includes(nextState)) {
    return {
      ok: false,
      error: `INVALID TRANSITION: Cannot move directly from ${currentState} to ${nextState}.`,
    };
  }

  return { ok: true };
}

/**
 * Enforces hard checkout gate: product must be APPROVED, destination must be route-eligible,
 * inventory > 0, and real price + facility signoff must be present.
 */
export function validateCheckoutEligibility(
  candidate: ProductCandidate,
  destinationState: string
): TransitionCheckResult {
  if (candidate.state !== "APPROVED") {
    return {
      ok: false,
      error: `CHECKOUT BLOCKED: '${candidate.dishName}' is in state '${candidate.state}'. Only APPROVED products are purchasable.`,
    };
  }
  if (!candidate.safetyEvidenceRef || !candidate.facilityLicenseRef || !candidate.regulatorySignoffBy) {
    return {
      ok: false,
      error: "CHECKOUT BLOCKED: Missing qualified reviewer regulatory or facility sign-off.",
    };
  }
  if (!candidate.eligibleStates.includes(destinationState.toUpperCase())) {
    return {
      ok: false,
      error: `ROUTE INELIGIBLE: Destination '${destinationState}' is not approved for this preservation format.`,
    };
  }
  if (candidate.inventoryCount <= 0) {
    return {
      ok: false,
      error: "OUT OF STOCK: No verified pilot inventory available.",
    };
  }
  if (candidate.priceCents === null || candidate.priceCents <= 0) {
    return {
      ok: false,
      error: "PRICE UNVERIFIED: Product pricing has not been finalized.",
    };
  }
  return { ok: true };
}
