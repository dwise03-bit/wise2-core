-- Add RECHECK for physically inconsistent charge readings (negative superheat/subcooling).
ALTER TYPE "HvacDiagnosticResult" ADD VALUE IF NOT EXISTS 'RECHECK';