# HVAC suite migrations (PR #327)

## Historical blocker (main chain)

`prisma migrate deploy` on an **empty** database can fail at migration `1721838000_add_audit_findings_proposals` because it references a legacy `Prospect` table that is not created in the current chain. **Do not rewrite migrations that may already be applied on production.**

Production and long-lived environments should continue using the established migrate history already on that database.

## This PR's HVAC migrations

Additive SQL only:

1. `packages/db/prisma/migrations/20261223120000_hvac_suite_phase1/migration.sql` — HVAC suite tables and enums.
2. `packages/db/prisma/migrations/20261224120000_hvac_company_timezone/migration.sql` — `HvacCompanySettings.timeZone` (default `America/New_York`).

## Proof on this VM (2026-12-24)

Database: shared dev Postgres (`DATABASE_URL` on the agent VM). HVAC migrations were already applied on this database before this proof run (typical of iterative PR work).

### 1) Schema drift vs `schema.prisma` (HVAC scope)

```bash
cd packages/db
export DATABASE_URL='postgresql://…'   # same URL as API

pnpm prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel prisma/schema.prisma
```

**Captured output** (saved at `/opt/cursor/artifacts/migration-diff-full.txt`):

```
[*] Changed the `blakkhail_carts` table
  [*] Altered column `expiresAt` (default changed from `Some(DbGenerated(Some("(now() + '30 days'::interval)")))` to `Some(DbGenerated(Some("now() + interval '30 days'")))`)
```

**Exit code:** `0` from `pnpm prisma migrate diff` (stderr empty).

**HVAC tables:** no `Hvac*` / `hvac_*` lines in the diff — the live database matches `schema.prisma` for everything this PR adds.

The only reported drift is an unrelated legacy `blakkhail_carts.expiresAt` default expression (pre-existing on this shared DB, not introduced by HVAC migrations).

### 2) Disposable “main + sample rows + apply PR migrations only”

Not fully automated on this VM:

- The DB role in `DATABASE_URL` cannot `CREATE DATABASE`, so Prisma cannot spin up a shadow DB for a clean from-empty replay without ops help.
- Docker is not available here to start a throwaway Postgres.

**Recommended operator sequence** (when you have a disposable instance):

```bash
export DATABASE_URL=postgresql://user:pass@localhost:5432/hvac_migrate_proof
createdb hvac_migrate_proof

cd packages/db
# Restore or migrate to main-shaped schema with a few non-HVAC rows you care about, then:
pnpm prisma migrate deploy
# Apply only through your normal pipeline, or manually ensure these two folders ran:
#   20261223120000_hvac_suite_phase1
#   20261224120000_hvac_company_timezone

pnpm prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --exit-code
# Expect exit 0 and no HVAC-related diff lines.

# Spot-check pre-existing rows still present, e.g.:
psql "$DATABASE_URL" -c 'SELECT COUNT(*) FROM "User";'
```

### Safe deployment steps (HVAC-enabled tenant)

1. Deploy API build that includes `HvacSuiteModule`.
2. Run migrations through your normal pipeline on a database that is **not** a blank `migrate deploy` from zero unless the Prospect migration issue is resolved separately.
3. Smoke: `GET /api/hvac-suite/dashboard` with tenant membership and JWT.
4. Optional demo seed (non-production only):

```bash
cd packages/db
HVAC_SUITE_DEMO_SEED=true HVAC_SUITE_UI_E2E=true pnpm dlx tsx prisma/seed-hvac-suite-demo.ts
```