# HVAC suite migrations (PR #327)

## Historical blocker (main chain)

`prisma migrate deploy` on an **empty** database can fail at migration `1721838000_add_audit_findings_proposals` because it references a legacy `Prospect` table that is not created in the current chain. **Do not rewrite migrations that may already be applied on production.**

Production and long-lived environments should continue using the established migrate history already on that database.

## This PR's HVAC migrations

Additive SQL only:

1. `packages/db/prisma/migrations/20261223120000_hvac_suite_phase1/migration.sql` — HVAC suite tables and enums.
2. `packages/db/prisma/migrations/20261224120000_hvac_company_timezone/migration.sql` — `HvacCompanySettings.timeZone` (default `America/New_York`).

### Prove PR migration on top of main-shaped data

On a database that already has the **main** schema (without HVAC tables):

```bash
export DATABASE_URL=postgresql://...
cd packages/db

# 1) Align to main schema (snapshot restore, existing prod clone, etc.)

# 2) Apply this PR's migrations in order (skip empty-DB deploy until Prospect migration is fixed separately)
pnpm prisma migrate deploy

# 3) Diff: migrated DB should match schema.prisma for HVAC models
pnpm prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --exit-code
```

Exit code `0` means no drift between the live database and `schema.prisma`.

### Safe deployment steps (HVAC-enabled tenant)

1. Deploy API build that includes `HvacSuiteModule`.
2. Run migrations through your normal pipeline on a database that is **not** a blank `migrate deploy` from zero unless the Prospect migration issue is resolved separately.
3. Smoke: `GET /api/hvac-suite/dashboard` with tenant membership and JWT.
4. Optional demo seed (non-production only): `HVAC_SUITE_DEMO_SEED=true` and `packages/db/prisma/seed-hvac-suite-demo.ts`.