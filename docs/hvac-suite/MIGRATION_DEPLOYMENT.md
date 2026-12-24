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

### 2) Disposable replay (agent VM 2026-12-24 evening)

Disposable cluster (user-owned data directory, custom socket — avoids `/var/run/postgresql` permission errors):

```bash
PROOF_DIR=/tmp/hvac-migrate-proof3
/usr/lib/postgresql/16/bin/initdb -D "$PROOF_DIR/data" -U proof --auth=trust
/usr/lib/postgresql/16/bin/pg_ctl -D "$PROOF_DIR/data" -o "-p 54328 -k $PROOF_DIR" -l "$PROOF_DIR/log" start
/usr/lib/postgresql/16/bin/createdb -h 127.0.0.1 -p 54328 -U proof hvac_proof

export DATABASE_URL=postgresql://proof@127.0.0.1:54328/hvac_proof
cd packages/db
pnpm prisma migrate deploy
```

**Result:** `migrate deploy` fails at legacy migration `1721838000_add_audit_findings_proposals` with `relation "Prospect" does not exist` (same historical blocker as documented above). Full log tail: `/opt/cursor/artifacts/migrate-disposable-tail.log`.

**HVAC-only SQL in this PR:** grep shows **no** `DROP TABLE` in:

- `packages/db/prisma/migrations/20261223120000_hvac_suite_phase1/migration.sql`
- `packages/db/prisma/migrations/20261224120000_hvac_company_timezone/migration.sql`

On databases that already have main-shaped schema (e.g. `wise2_hvac_e2e`), only these additive folders need to apply; they do not rewrite existing tables.

### 3) Recommended operator sequence (greenfield disposable)

When you have a disposable instance that is **not** migrating from empty main chain:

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