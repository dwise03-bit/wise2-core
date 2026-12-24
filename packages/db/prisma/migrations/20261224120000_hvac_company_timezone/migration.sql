-- Additive: company timezone for HVAC dashboard MTD and office display (PR #327).

ALTER TABLE "HvacCompanySettings"
ADD COLUMN IF NOT EXISTS "timeZone" TEXT NOT NULL DEFAULT 'America/New_York';