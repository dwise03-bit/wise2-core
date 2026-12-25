import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantService } from '../revenue-os/tenant/tenant.service';
import { HvacSuiteController } from './hvac-suite.controller';
import { HvacSuitePublicController } from './hvac-suite-public.controller';
import { HvacSuiteTenantGuard } from './guards/hvac-suite-tenant.guard';
import { HvacSuiteRoleGuard } from './guards/hvac-suite-role.guard';
import { HvacAccessService } from './services/hvac-access.service';
import { HvacAuditService } from './services/hvac-audit.service';
import { HvacApprovalService } from './services/hvac-approval.service';
import { HvacCustomersService } from './services/hvac-customers.service';
import { HvacEquipmentService } from './services/hvac-equipment.service';
import { HvacInvoicesService } from './services/hvac-invoices.service';
import { HvacJobsService } from './services/hvac-jobs.service';
import { HvacPaymentsService } from './services/hvac-payments.service';
import { HvacPriceItemsService } from './services/hvac-price-items.service';
import { HvacDashboardService } from './services/hvac-dashboard.service';
import { HvacLeadsService } from './services/hvac-leads.service';
import { HvacTeamService } from './services/hvac-team.service';
import { HvacQuotesService } from './services/hvac-quotes.service';
import { HvacReadingsService } from './services/hvac-readings.service';
import { HvacReportsService } from './services/hvac-reports.service';
import { HvacSettingsService } from './services/hvac-settings.service';
import { HvacDiagnosticsService } from './services/diagnostics.service';
import { HvacNumberingService } from './services/numbering.service';
import { HvacIdempotencyService } from './services/hvac-idempotency.service';
import { HvacUploadStorageService } from './services/hvac-upload-storage.service';
import { HvacJobAttachmentsService } from './services/hvac-job-attachments.service';
import { HvacQuoteTemplatesService } from './services/hvac-quote-templates.service';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [HvacSuiteController, HvacSuitePublicController],
  providers: [
    TenantService,
    HvacSuiteTenantGuard,
    HvacSuiteRoleGuard,
    HvacAccessService,
    HvacAuditService,
    HvacNumberingService,
    HvacDiagnosticsService,
    HvacSettingsService,
    HvacCustomersService,
    HvacEquipmentService,
    HvacJobsService,
    HvacReadingsService,
    HvacQuotesService,
    HvacApprovalService,
    HvacInvoicesService,
    HvacPaymentsService,
    HvacReportsService,
    HvacPriceItemsService,
    HvacDashboardService,
    HvacLeadsService,
    HvacTeamService,
    HvacIdempotencyService,
    HvacUploadStorageService,
    HvacJobAttachmentsService,
    HvacQuoteTemplatesService,
  ],
  exports: [HvacJobsService, HvacReadingsService],
})
export class HvacSuiteModule {}