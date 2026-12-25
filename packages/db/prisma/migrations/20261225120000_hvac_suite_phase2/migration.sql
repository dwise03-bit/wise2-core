-- WISE² HVAC service suite phase 2 (additive)

-- Price book: category, cost, flat-rate kind
ALTER TYPE "HvacPriceItemKind" ADD VALUE 'FLAT_RATE';

ALTER TABLE "HvacPriceItem" ADD COLUMN IF NOT EXISTS "category" TEXT;
ALTER TABLE "HvacPriceItem" ADD COLUMN IF NOT EXISTS "unitCostCents" INTEGER;

-- Company settings: document email
ALTER TABLE "HvacCompanySettings" ADD COLUMN IF NOT EXISTS "email" TEXT;

-- Job test-in / test-out comparison snapshot
ALTER TABLE "HvacJob" ADD COLUMN IF NOT EXISTS "readingComparisonJson" JSONB;

CREATE TYPE "HvacJobAttachmentTag" AS ENUM ('BEFORE', 'AFTER', 'NAMEPLATE', 'PROBLEM', 'OTHER');
CREATE TYPE "HvacJobAttachmentKind" AS ENUM ('IMAGE', 'PDF');

CREATE TABLE "HvacJobAttachment" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "uploadedByUserId" TEXT NOT NULL,
  "tag" "HvacJobAttachmentTag" NOT NULL,
  "kind" "HvacJobAttachmentKind" NOT NULL,
  "storedName" TEXT NOT NULL,
  "thumbStoredName" TEXT,
  "mimeType" TEXT NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "width" INTEGER,
  "height" INTEGER,
  "includeOnCustomerReport" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvacJobAttachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacJobAttachment_tenantId_idx" ON "HvacJobAttachment"("tenantId");
CREATE INDEX "HvacJobAttachment_jobId_idx" ON "HvacJobAttachment"("jobId");

ALTER TABLE "HvacJobAttachment" ADD CONSTRAINT "HvacJobAttachment_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacJobAttachment" ADD CONSTRAINT "HvacJobAttachment_jobId_fkey"
  FOREIGN KEY ("jobId") REFERENCES "HvacJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "HvacQuoteTemplate" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "summary" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HvacQuoteTemplate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacQuoteTemplate_tenantId_idx" ON "HvacQuoteTemplate"("tenantId");

ALTER TABLE "HvacQuoteTemplate" ADD CONSTRAINT "HvacQuoteTemplate_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "HvacQuoteTemplateLine" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "optionPosition" INTEGER NOT NULL,
  "linePosition" INTEGER NOT NULL,
  "priceItemId" TEXT,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(12,4) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HvacQuoteTemplateLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacQuoteTemplateLine_tenantId_idx" ON "HvacQuoteTemplateLine"("tenantId");
CREATE INDEX "HvacQuoteTemplateLine_templateId_idx" ON "HvacQuoteTemplateLine"("templateId");

ALTER TABLE "HvacQuoteTemplateLine" ADD CONSTRAINT "HvacQuoteTemplateLine_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteTemplateLine" ADD CONSTRAINT "HvacQuoteTemplateLine_templateId_fkey"
  FOREIGN KEY ("templateId") REFERENCES "HvacQuoteTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteTemplateLine" ADD CONSTRAINT "HvacQuoteTemplateLine_priceItemId_fkey"
  FOREIGN KEY ("priceItemId") REFERENCES "HvacPriceItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "HvacSyncIdempotency" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "operation" TEXT NOT NULL,
  "statusCode" INTEGER NOT NULL,
  "responseJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvacSyncIdempotency_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacSyncIdempotency_tenantId_userId_idempotencyKey_key"
  ON "HvacSyncIdempotency"("tenantId", "userId", "idempotencyKey");
CREATE INDEX "HvacSyncIdempotency_tenantId_idx" ON "HvacSyncIdempotency"("tenantId");

ALTER TABLE "HvacSyncIdempotency" ADD CONSTRAINT "HvacSyncIdempotency_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;