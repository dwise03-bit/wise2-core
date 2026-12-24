-- WISE² HVAC service suite phase 1 (additive)

CREATE TYPE "HvacEquipmentType" AS ENUM (
  'ac_condenser',
  'heat_pump',
  'furnace',
  'air_handler',
  'package_unit',
  'mini_split',
  'other'
);

CREATE TYPE "HvacRefrigerantType" AS ENUM (
  'R_410A',
  'R_32',
  'R_454B',
  'R_407C',
  'R_22',
  'R_134a',
  'other'
);

CREATE TYPE "HvacMeteringDevice" AS ENUM ('txv', 'piston', 'eev', 'unknown');

CREATE TYPE "HvacJobType" AS ENUM ('service', 'maintenance', 'install', 'estimate');

CREATE TYPE "HvacJobStatus" AS ENUM (
  'SCHEDULED',
  'DISPATCHED',
  'EN_ROUTE',
  'ON_SITE',
  'DIAGNOSING',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'COMPLETED',
  'INVOICED',
  'PAID',
  'CANCELLED'
);

CREATE TYPE "HvacJobPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'EMERGENCY');

CREATE TYPE "HvacReadingKind" AS ENUM ('TEST_IN', 'TEST_OUT', 'OTHER');

CREATE TYPE "HvacReadingMode" AS ENUM ('COOLING', 'HEATING');

CREATE TYPE "HvacReadingSource" AS ENUM ('MANUAL', 'LIVE_TOOL', 'IMPORTED', 'SIMULATED');

CREATE TYPE "HvacDiagnosticResult" AS ENUM ('OK', 'LOW', 'HIGH', 'NOT_CHECKED', 'NEEDS_OEM_TARGET');

CREATE TYPE "HvacPriceItemKind" AS ENUM ('SERVICE', 'MATERIAL', 'EQUIPMENT', 'LABOR');

CREATE TYPE "HvacQuoteStatus" AS ENUM ('DRAFT', 'PRESENTED', 'APPROVED', 'DECLINED', 'EXPIRED');

CREATE TYPE "HvacApprovalDecision" AS ENUM ('APPROVED', 'DECLINED');

CREATE TYPE "HvacApprovalMethod" AS ENUM ('ON_DEVICE', 'LINK');

CREATE TYPE "HvacInvoiceStatus" AS ENUM ('DRAFT', 'SENT', 'PART_PAID', 'PAID', 'VOID');

CREATE TYPE "HvacPaymentMethod" AS ENUM ('CASH', 'CHECK', 'CARD_EXTERNAL', 'OTHER');

CREATE TYPE "HvacReportStatus" AS ENUM ('DRAFT', 'FINAL');

CREATE TABLE "HvacCompanySettings" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "displayName" TEXT,
  "address" TEXT,
  "phone" TEXT,
  "licenseNumber" TEXT,
  "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
  "nextJobNumber" INTEGER NOT NULL DEFAULT 1000,
  "nextQuoteNumber" INTEGER NOT NULL DEFAULT 1000,
  "nextInvoiceNumber" INTEGER NOT NULL DEFAULT 1000,
  "taxRateBps" INTEGER NOT NULL DEFAULT 0,
  "subcoolToleranceF" DOUBLE PRECISION NOT NULL DEFAULT 3,
  "superheatToleranceF" DOUBLE PRECISION NOT NULL DEFAULT 3,
  "paymentTermsText" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacCompanySettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacCompanySettings_tenantId_key" ON "HvacCompanySettings"("tenantId");

CREATE TABLE "HvacCustomer" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT NOT NULL,
  "companyName" TEXT,
  "phone" TEXT NOT NULL,
  "email" TEXT,
  "billingAddress" TEXT,
  "notes" TEXT,
  "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacCustomer_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacCustomer_tenantId_idx" ON "HvacCustomer"("tenantId");

CREATE TABLE "HvacLocation" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "address1" TEXT NOT NULL,
  "address2" TEXT,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "postalCode" TEXT NOT NULL,
  "accessNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacLocation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacLocation_tenantId_idx" ON "HvacLocation"("tenantId");
CREATE INDEX "HvacLocation_customerId_idx" ON "HvacLocation"("customerId");

CREATE TABLE "HvacEquipment" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "equipmentType" "HvacEquipmentType" NOT NULL,
  "manufacturer" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "serial" TEXT NOT NULL,
  "refrigerant" "HvacRefrigerantType" NOT NULL,
  "meteringDevice" "HvacMeteringDevice" NOT NULL DEFAULT 'unknown',
  "nominalTons" DOUBLE PRECISION,
  "voltage" TEXT,
  "phase" TEXT,
  "filterSize" TEXT,
  "installDate" TIMESTAMP(3),
  "warrantyEnd" TIMESTAMP(3),
  "nameplatePhotoUrl" TEXT,
  "oemTargetSubcoolF" DOUBLE PRECISION,
  "oemTargetSuperheatF" DOUBLE PRECISION,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacEquipment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacEquipment_tenantId_idx" ON "HvacEquipment"("tenantId");
CREATE INDEX "HvacEquipment_locationId_idx" ON "HvacEquipment"("locationId");

CREATE TABLE "HvacJob" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobNumber" INTEGER NOT NULL,
  "customerId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "equipmentId" TEXT,
  "assignedUserId" TEXT,
  "scheduledStart" TIMESTAMP(3) NOT NULL,
  "scheduledEnd" TIMESTAMP(3),
  "jobType" "HvacJobType" NOT NULL DEFAULT 'service',
  "priority" "HvacJobPriority" NOT NULL DEFAULT 'NORMAL',
  "complaint" TEXT NOT NULL,
  "status" "HvacJobStatus" NOT NULL DEFAULT 'SCHEDULED',
  "officeNotes" TEXT,
  "techNotes" TEXT,
  "legacyFieldTechJobId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacJob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacJob_tenantId_jobNumber_key" ON "HvacJob"("tenantId", "jobNumber");
CREATE INDEX "HvacJob_tenantId_idx" ON "HvacJob"("tenantId");
CREATE INDEX "HvacJob_assignedUserId_idx" ON "HvacJob"("assignedUserId");
CREATE INDEX "HvacJob_scheduledStart_idx" ON "HvacJob"("scheduledStart");
CREATE INDEX "HvacJob_status_idx" ON "HvacJob"("status");

CREATE TABLE "HvacReadingSet" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "equipmentId" TEXT,
  "kind" "HvacReadingKind" NOT NULL DEFAULT 'TEST_IN',
  "mode" "HvacReadingMode" NOT NULL DEFAULT 'COOLING',
  "source" "HvacReadingSource" NOT NULL DEFAULT 'MANUAL',
  "capturedAt" TIMESTAMP(3) NOT NULL,
  "capturedByUserId" TEXT NOT NULL,
  "refrigerant" "HvacRefrigerantType",
  "suctionPsig" DOUBLE PRECISION,
  "liquidPsig" DOUBLE PRECISION,
  "suctionLineTempF" DOUBLE PRECISION,
  "liquidLineTempF" DOUBLE PRECISION,
  "dischargeTempF" DOUBLE PRECISION,
  "outdoorDbF" DOUBLE PRECISION,
  "indoorWbF" DOUBLE PRECISION,
  "returnDbF" DOUBLE PRECISION,
  "supplyDbF" DOUBLE PRECISION,
  "returnWbF" DOUBLE PRECISION,
  "supplyWbF" DOUBLE PRECISION,
  "returnStaticInWc" DOUBLE PRECISION,
  "supplyStaticInWc" DOUBLE PRECISION,
  "voltageL1" DOUBLE PRECISION,
  "voltageL2" DOUBLE PRECISION,
  "currentL1" DOUBLE PRECISION,
  "currentL2" DOUBLE PRECISION,
  "capacitanceMfd" DOUBLE PRECISION,
  "suctionDewF" DOUBLE PRECISION,
  "liquidBubbleF" DOUBLE PRECISION,
  "superheatF" DOUBLE PRECISION,
  "subcoolingF" DOUBLE PRECISION,
  "deltaTF" DOUBLE PRECISION,
  "tespInWc" DOUBLE PRECISION,
  "calcVersion" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacReadingSet_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacReadingSet_tenantId_idx" ON "HvacReadingSet"("tenantId");
CREATE INDEX "HvacReadingSet_jobId_idx" ON "HvacReadingSet"("jobId");

CREATE TABLE "HvacDiagnosticCheck" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "readingSetId" TEXT NOT NULL,
  "checkKey" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "measuredValue" TEXT,
  "referenceText" TEXT NOT NULL,
  "result" "HvacDiagnosticResult" NOT NULL,
  "explanation" TEXT NOT NULL,
  "ruleVersion" TEXT NOT NULL DEFAULT 'phase1-v1',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HvacDiagnosticCheck_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacDiagnosticCheck_tenantId_idx" ON "HvacDiagnosticCheck"("tenantId");
CREATE INDEX "HvacDiagnosticCheck_readingSetId_idx" ON "HvacDiagnosticCheck"("readingSetId");

CREATE TABLE "HvacPriceItem" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "code" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "kind" "HvacPriceItemKind" NOT NULL DEFAULT 'SERVICE',
  "unitPriceCents" INTEGER NOT NULL,
  "taxable" BOOLEAN NOT NULL DEFAULT true,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacPriceItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacPriceItem_tenantId_idx" ON "HvacPriceItem"("tenantId");

CREATE TABLE "HvacQuote" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "quoteNumber" INTEGER NOT NULL,
  "status" "HvacQuoteStatus" NOT NULL DEFAULT 'DRAFT',
  "presentedAt" TIMESTAMP(3),
  "decidedAt" TIMESTAMP(3),
  "notes" TEXT,
  "lockedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacQuote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacQuote_tenantId_quoteNumber_key" ON "HvacQuote"("tenantId", "quoteNumber");
CREATE INDEX "HvacQuote_tenantId_idx" ON "HvacQuote"("tenantId");
CREATE INDEX "HvacQuote_jobId_idx" ON "HvacQuote"("jobId");

CREATE TABLE "HvacQuoteOption" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "quoteId" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "summary" TEXT,
  "subtotalCents" INTEGER NOT NULL DEFAULT 0,
  "taxCents" INTEGER NOT NULL DEFAULT 0,
  "totalCents" INTEGER NOT NULL DEFAULT 0,
  "selected" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacQuoteOption_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacQuoteOption_tenantId_idx" ON "HvacQuoteOption"("tenantId");
CREATE INDEX "HvacQuoteOption_quoteId_idx" ON "HvacQuoteOption"("quoteId");

CREATE TABLE "HvacQuoteLine" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "optionId" TEXT NOT NULL,
  "priceItemId" TEXT,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(12,4) NOT NULL,
  "unitPriceCents" INTEGER NOT NULL,
  "lineTotalCents" INTEGER NOT NULL,
  "taxable" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacQuoteLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacQuoteLine_tenantId_idx" ON "HvacQuoteLine"("tenantId");
CREATE INDEX "HvacQuoteLine_optionId_idx" ON "HvacQuoteLine"("optionId");

CREATE TABLE "HvacApproval" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "quoteId" TEXT NOT NULL,
  "optionId" TEXT NOT NULL,
  "decision" "HvacApprovalDecision" NOT NULL,
  "signerName" TEXT NOT NULL,
  "signaturePng" TEXT NOT NULL,
  "signedAt" TIMESTAMP(3) NOT NULL,
  "method" "HvacApprovalMethod" NOT NULL,
  "ipHash" TEXT,
  "tokenId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HvacApproval_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacApproval_quoteId_key" ON "HvacApproval"("quoteId");
CREATE INDEX "HvacApproval_tenantId_idx" ON "HvacApproval"("tenantId");

CREATE TABLE "HvacApprovalLink" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "quoteId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HvacApprovalLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacApprovalLink_tokenHash_key" ON "HvacApprovalLink"("tokenHash");
CREATE INDEX "HvacApprovalLink_tenantId_idx" ON "HvacApprovalLink"("tenantId");
CREATE INDEX "HvacApprovalLink_quoteId_idx" ON "HvacApprovalLink"("quoteId");

CREATE TABLE "HvacInvoice" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "quoteId" TEXT,
  "invoiceNumber" TEXT NOT NULL,
  "status" "HvacInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
  "issuedAt" TIMESTAMP(3) NOT NULL,
  "dueAt" TIMESTAMP(3),
  "subtotalCents" INTEGER NOT NULL,
  "taxCents" INTEGER NOT NULL,
  "totalCents" INTEGER NOT NULL,
  "paidCents" INTEGER NOT NULL DEFAULT 0,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacInvoice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacInvoice_tenantId_invoiceNumber_key" ON "HvacInvoice"("tenantId", "invoiceNumber");
CREATE UNIQUE INDEX "HvacInvoice_jobId_key" ON "HvacInvoice"("jobId");
CREATE INDEX "HvacInvoice_tenantId_idx" ON "HvacInvoice"("tenantId");

CREATE TABLE "HvacInvoiceLine" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(12,4) NOT NULL,
  "unitPriceCents" INTEGER NOT NULL,
  "lineTotalCents" INTEGER NOT NULL,
  "taxable" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HvacInvoiceLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacInvoiceLine_tenantId_idx" ON "HvacInvoiceLine"("tenantId");
CREATE INDEX "HvacInvoiceLine_invoiceId_idx" ON "HvacInvoiceLine"("invoiceId");

CREATE TABLE "HvacPayment" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "method" "HvacPaymentMethod" NOT NULL,
  "reference" TEXT,
  "receivedAt" TIMESTAMP(3) NOT NULL,
  "recordedByUserId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HvacPayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacPayment_tenantId_idx" ON "HvacPayment"("tenantId");
CREATE INDEX "HvacPayment_invoiceId_idx" ON "HvacPayment"("invoiceId");

CREATE TABLE "HvacReport" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "status" "HvacReportStatus" NOT NULL DEFAULT 'DRAFT',
  "customerSummary" TEXT NOT NULL DEFAULT '',
  "recommendations" TEXT NOT NULL DEFAULT '',
  "snapshotJson" JSONB NOT NULL DEFAULT '{}',
  "finalizedAt" TIMESTAMP(3),
  "reportTokenHash" TEXT,
  "reportTokenExpiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HvacReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HvacReport_jobId_key" ON "HvacReport"("jobId");
CREATE INDEX "HvacReport_tenantId_idx" ON "HvacReport"("tenantId");

CREATE TABLE "HvacAuditEvent" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "entity" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "detail" JSONB NOT NULL DEFAULT '{}',

  CONSTRAINT "HvacAuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HvacAuditEvent_tenantId_idx" ON "HvacAuditEvent"("tenantId");
CREATE INDEX "HvacAuditEvent_entity_entityId_idx" ON "HvacAuditEvent"("entity", "entityId");

ALTER TABLE "HvacCompanySettings" ADD CONSTRAINT "HvacCompanySettings_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacCustomer" ADD CONSTRAINT "HvacCustomer_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacLocation" ADD CONSTRAINT "HvacLocation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacLocation" ADD CONSTRAINT "HvacLocation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "HvacCustomer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacEquipment" ADD CONSTRAINT "HvacEquipment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacEquipment" ADD CONSTRAINT "HvacEquipment_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "HvacLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacJob" ADD CONSTRAINT "HvacJob_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacJob" ADD CONSTRAINT "HvacJob_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "HvacCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HvacJob" ADD CONSTRAINT "HvacJob_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "HvacLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HvacJob" ADD CONSTRAINT "HvacJob_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "HvacEquipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HvacReadingSet" ADD CONSTRAINT "HvacReadingSet_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacReadingSet" ADD CONSTRAINT "HvacReadingSet_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HvacJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacReadingSet" ADD CONSTRAINT "HvacReadingSet_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "HvacEquipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HvacDiagnosticCheck" ADD CONSTRAINT "HvacDiagnosticCheck_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacDiagnosticCheck" ADD CONSTRAINT "HvacDiagnosticCheck_readingSetId_fkey" FOREIGN KEY ("readingSetId") REFERENCES "HvacReadingSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacPriceItem" ADD CONSTRAINT "HvacPriceItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuote" ADD CONSTRAINT "HvacQuote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuote" ADD CONSTRAINT "HvacQuote_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HvacJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteOption" ADD CONSTRAINT "HvacQuoteOption_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteOption" ADD CONSTRAINT "HvacQuoteOption_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "HvacQuote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteLine" ADD CONSTRAINT "HvacQuoteLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteLine" ADD CONSTRAINT "HvacQuoteLine_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "HvacQuoteOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacQuoteLine" ADD CONSTRAINT "HvacQuoteLine_priceItemId_fkey" FOREIGN KEY ("priceItemId") REFERENCES "HvacPriceItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HvacApproval" ADD CONSTRAINT "HvacApproval_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacApproval" ADD CONSTRAINT "HvacApproval_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "HvacQuote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacApproval" ADD CONSTRAINT "HvacApproval_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "HvacQuoteOption"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HvacApprovalLink" ADD CONSTRAINT "HvacApprovalLink_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacApprovalLink" ADD CONSTRAINT "HvacApprovalLink_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "HvacQuote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacInvoice" ADD CONSTRAINT "HvacInvoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacInvoice" ADD CONSTRAINT "HvacInvoice_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HvacJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacInvoice" ADD CONSTRAINT "HvacInvoice_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "HvacQuote"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HvacInvoiceLine" ADD CONSTRAINT "HvacInvoiceLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacInvoiceLine" ADD CONSTRAINT "HvacInvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "HvacInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacPayment" ADD CONSTRAINT "HvacPayment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacPayment" ADD CONSTRAINT "HvacPayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "HvacInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacReport" ADD CONSTRAINT "HvacReport_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacReport" ADD CONSTRAINT "HvacReport_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HvacJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HvacAuditEvent" ADD CONSTRAINT "HvacAuditEvent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;