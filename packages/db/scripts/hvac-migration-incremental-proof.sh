#!/usr/bin/env bash
# Proves HVAC branch migrations apply cleanly on top of main-shaped schema + sample rows.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
PROOF_DIR="${TMPDIR:-/tmp}/hvac-migration-proof-$$"
MAIN_SCHEMA="$PROOF_DIR/schema-main.prisma"
BRANCH_SCHEMA="$ROOT/packages/db/prisma/schema.prisma"
mkdir -p "$PROOF_DIR/pgdata" "$PROOF_DIR/pgsock"
export PGDATA="$PROOF_DIR/pgdata"
PROOF_PORT="${HVAC_MIGRATION_PROOF_PORT:-54329}"
export DATABASE_URL="postgresql://proof:proof@127.0.0.1:${PROOF_PORT}/hvac_proof"

MIGRATION_FILES=(
  "$ROOT/packages/db/prisma/migrations/20261223120000_hvac_suite_phase1/migration.sql"
  "$ROOT/packages/db/prisma/migrations/20261224120000_hvac_company_timezone/migration.sql"
  "$ROOT/packages/db/prisma/migrations/20261224200000_hvac_diagnostic_recheck/migration.sql"
)

if [[ "${HVAC_PROOF_NEGATIVE_TEST:-}" == "skip_recheck" ]]; then
  echo "Negative test: applying HVAC migrations without recheck enum migration"
  MIGRATION_FILES=(
    "$ROOT/packages/db/prisma/migrations/20261223120000_hvac_suite_phase1/migration.sql"
    "$ROOT/packages/db/prisma/migrations/20261224120000_hvac_company_timezone/migration.sql"
  )
fi

hvac_drift_in_diff() {
  local diff_text="$1"
  echo "$diff_text" | rg -q '"Hvac|ALTER TYPE "Hvac|CREATE TYPE "Hvac|HvacDiagnosticResult|HvacReading'
}

if ! command -v initdb >/dev/null; then
  echo "initdb not found; install PostgreSQL client tools" >&2
  exit 1
fi

initdb -A trust -U proof --locale=C -E UTF8 "$PGDATA" >/dev/null
pg_ctl -D "$PGDATA" -o "-p $PROOF_PORT -k $PROOF_DIR/pgsock" -l "$PROOF_DIR/postgres.log" start
trap 'pg_ctl -D "$PGDATA" -m fast stop >/dev/null 2>&1 || true' EXIT
until pg_isready -h "$PROOF_DIR/pgsock" -p "$PROOF_PORT" -U proof >/dev/null 2>&1; do sleep 0.2; done
createdb -h "$PROOF_DIR/pgsock" -p "$PROOF_PORT" -U proof hvac_proof

git -C "$ROOT" show origin/main:packages/db/prisma/schema.prisma >"$MAIN_SCHEMA"
pnpm --filter @wise2/db exec prisma db push --schema "$MAIN_SCHEMA" --skip-generate

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "User" (id, email, name, "passwordHash", "createdAt", "updatedAt")
VALUES ('proof-user', 'proof@example.invalid', 'Proof User', 'proof-placeholder-hash', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
INSERT INTO "Tenant" (id, slug, name, state, "createdAt", "updatedAt")
VALUES ('proof-tenant', 'proof-tenant', 'Proof Tenant', 'ACTIVE', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
SQL
echo "Sample rows inserted"

USER_COUNT_BEFORE="$(psql "$DATABASE_URL" -tAc 'SELECT COUNT(*) FROM "User"')"
TENANT_COUNT_BEFORE="$(psql "$DATABASE_URL" -tAc 'SELECT COUNT(*) FROM "Tenant"')"
USER_SNAPSHOT_BEFORE="$(psql "$DATABASE_URL" -tAc "SELECT email || '|' || name FROM \"User\" WHERE id = 'proof-user'")"
TENANT_SNAPSHOT_BEFORE="$(psql "$DATABASE_URL" -tAc "SELECT slug || '|' || name || '|' || state FROM \"Tenant\" WHERE id = 'proof-tenant'")"
echo "Before HVAC SQL: User count=$USER_COUNT_BEFORE Tenant count=$TENANT_COUNT_BEFORE"
echo "Before HVAC SQL: User values=$USER_SNAPSHOT_BEFORE Tenant values=$TENANT_SNAPSHOT_BEFORE"

for f in "${MIGRATION_FILES[@]}"; do
  echo "Applying $(basename "$(dirname "$f")")..."
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done

USER_COUNT_AFTER="$(psql "$DATABASE_URL" -tAc 'SELECT COUNT(*) FROM "User"')"
TENANT_COUNT_AFTER="$(psql "$DATABASE_URL" -tAc 'SELECT COUNT(*) FROM "Tenant"')"
USER_SNAPSHOT_AFTER="$(psql "$DATABASE_URL" -tAc "SELECT email || '|' || name FROM \"User\" WHERE id = 'proof-user'")"
TENANT_SNAPSHOT_AFTER="$(psql "$DATABASE_URL" -tAc "SELECT slug || '|' || name || '|' || state FROM \"Tenant\" WHERE id = 'proof-tenant'")"

if [[ "$USER_COUNT_BEFORE" != "$USER_COUNT_AFTER" || "$TENANT_COUNT_BEFORE" != "$TENANT_COUNT_AFTER" ]]; then
  echo "Row count changed: User $USER_COUNT_BEFORE->$USER_COUNT_AFTER Tenant $TENANT_COUNT_BEFORE->$TENANT_COUNT_AFTER" >&2
  exit 1
fi
if [[ "$USER_SNAPSHOT_BEFORE" != "$USER_SNAPSHOT_AFTER" || "$TENANT_SNAPSHOT_BEFORE" != "$TENANT_SNAPSHOT_AFTER" ]]; then
  echo "Sample row values changed:" >&2
  echo "  User: $USER_SNAPSHOT_BEFORE -> $USER_SNAPSHOT_AFTER" >&2
  echo "  Tenant: $TENANT_SNAPSHOT_BEFORE -> $TENANT_SNAPSHOT_AFTER" >&2
  exit 1
fi
echo "Sample row counts and values unchanged"

set +e
DIFF_SCRIPT="$(pnpm --filter @wise2/db exec prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel "$BRANCH_SCHEMA" \
  --script 2>&1)"
DIFF_EXIT=$?
set -e
if [[ "$DIFF_EXIT" -ne 0 && "$DIFF_EXIT" -ne 2 ]]; then
  echo "prisma migrate diff failed (exit $DIFF_EXIT):" >&2
  echo "$DIFF_SCRIPT" >&2
  exit 1
fi

if hvac_drift_in_diff "$DIFF_SCRIPT"; then
  echo "HVAC schema drift detected after incremental migrations:" >&2
  echo "$DIFF_SCRIPT" | rg '"Hvac|ALTER TYPE "Hvac|CREATE TYPE "Hvac|HvacDiagnostic|HvacReading' >&2 || true
  exit 1
fi

if [[ -n "${DIFF_SCRIPT// }" ]]; then
  echo "Note: non-HVAC drift vs branch schema (ignored for this proof):"
  echo "$DIFF_SCRIPT" | head -20
fi

echo "HVAC incremental migration proof: OK"