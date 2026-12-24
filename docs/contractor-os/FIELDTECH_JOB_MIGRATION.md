# Field Tech v1 jobs vs HVAC suite jobs

## Problem

Field Tech historically loaded work orders from `GET /v1/fieldtech/jobs`. Phase 1 HVAC suite jobs live under `GET /hvac-suite/jobs` with Prisma models (`HvacJob`, etc.).

Switching the demo app to suite-only would hide active v1 jobs until each one is recreated in the suite.

## Behavior (wise-hvac-demo)

When `WISE_HVAC_DEMO_MODE` is not `true` and the user is signed in:

1. **List** — Merge suite jobs with legacy v1 jobs. Legacy rows are omitted when an `HvacJob.legacyFieldTechJobId` matches the v1 id (migration link).
2. **Get / patch** — Try suite first by id; on 404, fall back to `v1/fieldtech/jobs/:id`.
3. **Demo mode** — Still uses in-memory `field-data` jobs only.

## Migration path

1. Create the equivalent `HvacCustomer`, location, equipment, and `HvacJob` in the suite (office or API).
2. Set `HvacJob.legacyFieldTechJobId` to the original v1 job id so the legacy row disappears from the merged list.
3. Retire the v1 job when the suite job is the system of record.

No automatic backfill is performed in phase 1; overlapping Revenue OS `ServiceJob` records are separate and are not shown in Field Tech.

## Code

- `apps/wise-hvac-demo/lib/legacy-fieldtech-jobs.ts`
- `apps/wise-hvac-demo/lib/field-jobs-server.ts`
- `apps/wise-hvac-demo/lib/suite-field-jobs.ts`