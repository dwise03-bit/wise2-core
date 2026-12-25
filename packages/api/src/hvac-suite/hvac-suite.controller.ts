import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { HvacJobAttachmentTag, HvacJobStatus, TenantRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { HvacRole, HvacTenantId, HvacUserId } from './decorators/hvac-suite.decorator';
import { HvacSuiteRoleGuard, HvacRoles } from './guards/hvac-suite-role.guard';
import { HvacSuiteTenantGuard } from './guards/hvac-suite-tenant.guard';
import { StaffApprovalDto } from './dto/approval.dto';
import { CreateHvacCustomerDto, UpdateHvacCustomerDto } from './dto/customers.dto';
import { CreateHvacEquipmentDto, UpdateHvacEquipmentDto } from './dto/equipment.dto';
import { CreateHvacInvoiceDto } from './dto/invoices.dto';
import { CreateHvacJobDto, UpdateHvacJobDto } from './dto/jobs.dto';
import { CreateHvacLocationDto, UpdateHvacLocationDto } from './dto/locations.dto';
import { RecordHvacPaymentDto } from './dto/payments.dto';
import { CreatePriceItemDto, UpdatePriceItemDto } from './dto/price-items.dto';
import { CreateHvacReadingSetDto } from './dto/readings.dto';
import { SaveHvacReportDto, ShareReportDto } from './dto/reports.dto';
import { UpdateHvacSettingsDto } from './dto/settings.dto';
import {
  CreateHvacQuoteDto,
  UpdateHvacQuoteDto,
  UpsertQuoteOptionDto,
} from './dto/quotes.dto';
import { CreateApprovalLinkDto } from './dto/approval.dto';
import { HvacApprovalService } from './services/hvac-approval.service';
import { HvacCustomersService } from './services/hvac-customers.service';
import { HvacEquipmentService } from './services/hvac-equipment.service';
import { HvacInvoicesService } from './services/hvac-invoices.service';
import { HvacJobsService } from './services/hvac-jobs.service';
import { HvacPaymentsService } from './services/hvac-payments.service';
import { HvacPriceItemsService } from './services/hvac-price-items.service';
import { HvacQuotesService } from './services/hvac-quotes.service';
import { HvacReadingsService } from './services/hvac-readings.service';
import { HvacReportsService } from './services/hvac-reports.service';
import { HvacSettingsService } from './services/hvac-settings.service';
import { HvacDashboardService } from './services/hvac-dashboard.service';
import { HvacLeadsService } from './services/hvac-leads.service';
import { HvacAccessService } from './services/hvac-access.service';
import { HvacTeamService } from './services/hvac-team.service';
import { ConvertLeadDto, CreateLeadDto } from './dto/leads.dto';
import {
  ApplyQuoteTemplateDto,
  CreateQuoteTemplateDto,
  UpdateQuoteTemplateDto,
} from './dto/quote-templates.dto';
import { HvacQuoteTemplatesService } from './services/hvac-quote-templates.service';
import { HvacJobAttachmentsService } from './services/hvac-job-attachments.service';

@ApiTags('HVAC Suite')
@ApiBearerAuth()
@Controller('hvac-suite')
@UseGuards(JwtAuthGuard, HvacSuiteTenantGuard, HvacSuiteRoleGuard)
export class HvacSuiteController {
  constructor(
    private readonly settings: HvacSettingsService,
    private readonly customers: HvacCustomersService,
    private readonly equipment: HvacEquipmentService,
    private readonly jobs: HvacJobsService,
    private readonly readings: HvacReadingsService,
    private readonly quotes: HvacQuotesService,
    private readonly approvals: HvacApprovalService,
    private readonly invoices: HvacInvoicesService,
    private readonly payments: HvacPaymentsService,
    private readonly reports: HvacReportsService,
    private readonly priceItems: HvacPriceItemsService,
    private readonly dashboard: HvacDashboardService,
    private readonly leads: HvacLeadsService,
    private readonly access: HvacAccessService,
    private readonly team: HvacTeamService,
    private readonly quoteTemplates: HvacQuoteTemplatesService,
    private readonly attachments: HvacJobAttachmentsService,
  ) {}

  @Get('me')
  getMe(
    @HvacTenantId() tenantId: string,
    @HvacUserId() userId: string,
    @HvacRole() role: TenantRole,
  ) {
    const canEditSettings =
      role === TenantRole.OWNER || role === TenantRole.ADMIN;
    const isOfficeRole =
      role === TenantRole.OWNER ||
      role === TenantRole.ADMIN ||
      role === TenantRole.DISPATCHER;
    return { userId, tenantId, role, canEditSettings, isOfficeRole };
  }

  @Get('dashboard')
  getDashboard(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
  ) {
    this.access.assertOffice(role);
    return this.dashboard.getStats(tenantId);
  }

  @Get('team/members')
  listTeamMembers(@HvacTenantId() tenantId: string, @HvacRole() role: TenantRole) {
    this.access.assertOffice(role);
    return this.team.listAssignable(tenantId);
  }

  @Get('leads')
  listLeads(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Query('search') search?: string,
  ) {
    return this.leads.list(tenantId, role, search);
  }

  @Post('leads')
  @HttpCode(201)
  createLead(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateLeadDto,
  ) {
    return this.leads.create(tenantId, role, userId, body);
  }

  @Post('leads/:id/convert')
  convertLead(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: ConvertLeadDto,
  ) {
    return this.leads.convert(tenantId, role, userId, id, body);
  }

  @Get('settings')
  getSettings(@HvacTenantId() tenantId: string) {
    return this.settings.get(tenantId);
  }

  @Patch('settings')
  updateSettings(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Body() body: UpdateHvacSettingsDto,
  ) {
    return this.settings.update(tenantId, role, body);
  }

  @Get('customers')
  listCustomers(@HvacTenantId() tenantId: string, @Query('search') search?: string) {
    return this.customers.listCustomers(tenantId, search);
  }

  @Get('customers/:id')
  getCustomer(@HvacTenantId() tenantId: string, @Param('id') id: string) {
    return this.customers.getCustomer(tenantId, id);
  }

  @Post('customers')
  createCustomer(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacCustomerDto,
  ) {
    return this.customers.createCustomer(tenantId, role, userId, body);
  }

  @Patch('customers/:id')
  updateCustomer(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: UpdateHvacCustomerDto,
  ) {
    return this.customers.updateCustomer(tenantId, role, userId, id, body);
  }

  @Post('customers/:customerId/locations')
  createLocation(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('customerId') customerId: string,
    @Body() body: CreateHvacLocationDto,
  ) {
    return this.customers.createLocation(tenantId, role, userId, customerId, body);
  }

  @Patch('locations/:locationId')
  updateLocation(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('locationId') locationId: string,
    @Body() body: UpdateHvacLocationDto,
  ) {
    return this.customers.updateLocation(tenantId, role, userId, locationId, body);
  }

  @Post('locations/:locationId/equipment')
  createEquipment(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Param('locationId') locationId: string,
    @Body() body: CreateHvacEquipmentDto,
  ) {
    return this.equipment.create(tenantId, role, locationId, body);
  }

  @Patch('equipment/:id')
  updateEquipment(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Param('id') id: string,
    @Body() body: UpdateHvacEquipmentDto,
  ) {
    return this.equipment.update(tenantId, role, id, body);
  }

  @Get('jobs')
  listJobs(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Query('status') status?: HvacJobStatus,
  ) {
    return this.jobs.list(tenantId, role, userId, status);
  }

  @Get('jobs/:id')
  getJob(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.jobs.get(tenantId, role, userId, id);
  }

  @Post('jobs')
  createJob(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacJobDto,
  ) {
    return this.jobs.create(tenantId, role, userId, body);
  }

  @Patch('jobs/:id')
  updateJob(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: UpdateHvacJobDto,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    return this.jobs.update(tenantId, role, userId, id, body, idempotencyKey);
  }

  @Get('jobs/:id/timeline')
  jobTimeline(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.jobs.timeline(tenantId, role, userId, id);
  }

  @Get('jobs/:jobId/readings')
  listReadings(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.readings.listForJob(tenantId, role, userId, jobId);
  }

  @Post('readings')
  @HttpCode(201)
  createReading(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacReadingSetDto,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    return this.readings.create(tenantId, role, userId, body, idempotencyKey);
  }

  @Get('jobs/:jobId/quotes')
  listQuotes(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.quotes.listForJob(tenantId, role, userId, jobId);
  }

  @Get('quotes/:id')
  getQuote(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.quotes.get(tenantId, role, userId, id);
  }

  @Post('quotes')
  createQuote(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacQuoteDto,
  ) {
    return this.quotes.create(tenantId, role, userId, body);
  }

  @Patch('quotes/:id')
  updateQuote(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: UpdateHvacQuoteDto,
  ) {
    return this.quotes.updateMeta(tenantId, role, userId, id, body);
  }

  @Post('quotes/:id/options')
  upsertQuoteOption(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') quoteId: string,
    @Body() body: UpsertQuoteOptionDto,
  ) {
    return this.quotes.upsertOption(tenantId, role, userId, quoteId, body);
  }

  @Post('quotes/:id/present')
  presentQuote(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.quotes.present(tenantId, role, userId, id);
  }

  @Post('quotes/:id/approval-links')
  createApprovalLink(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') quoteId: string,
    @Body() body: CreateApprovalLinkDto,
  ) {
    return this.approvals.createLink(tenantId, role, userId, quoteId, body);
  }

  @Post('quotes/:id/approve')
  approveOnDevice(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') quoteId: string,
    @Body() body: StaffApprovalDto,
  ) {
    return this.approvals.submitOnDevice(tenantId, role, userId, quoteId, body);
  }

  @Post('invoices')
  createInvoice(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacInvoiceDto,
  ) {
    return this.invoices.createFromQuote(tenantId, role, userId, body);
  }

  @Get('jobs/:jobId/invoice')
  getInvoice(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.invoices.getForJob(tenantId, role, userId, jobId);
  }

  @Post('invoices/:id/send')
  sendInvoice(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.invoices.send(tenantId, role, userId, id);
  }

  @Post('invoices/:id/payments')
  recordPayment(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') invoiceId: string,
    @Body() body: RecordHvacPaymentDto,
  ) {
    return this.payments.record(tenantId, role, userId, invoiceId, body);
  }

  @Get('jobs/:jobId/report')
  getReport(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.reports.getForJob(tenantId, role, userId, jobId);
  }

  @Put('jobs/:jobId/report')
  saveReport(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @Body() body: SaveHvacReportDto,
  ) {
    return this.reports.save(tenantId, role, userId, jobId, body);
  }

  @Post('jobs/:jobId/report/share-link')
  shareReport(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @Body() body: ShareReportDto,
  ) {
    return this.reports.createShareLink(tenantId, role, userId, jobId, body);
  }

  @Get('price-items')
  listPriceItems(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Query('search') search?: string,
    @Query('includeArchived') includeArchived?: string,
  ) {
    return this.priceItems.list(tenantId, role, {
      search,
      includeArchived: includeArchived === 'true',
    });
  }

  @Get('price-items/export.csv')
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportPriceItems(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Res() res: Response,
  ) {
    const csv = await this.priceItems.exportCsv(tenantId, role);
    res.setHeader('Content-Disposition', 'attachment; filename="wise2-price-book.csv"');
    res.send(csv);
  }

  @Post('price-items/import/validate')
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN)
  validatePriceImport(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Body() body: { csv: string },
  ) {
    return this.priceItems.validateImport(tenantId, role, body.csv);
  }

  @Post('price-items/import')
  @HttpCode(201)
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN)
  commitPriceImport(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: { csv: string; mode?: 'append' | 'replace' },
  ) {
    return this.priceItems.commitImport(tenantId, role, userId, body.csv, body.mode ?? 'append');
  }

  @Post('price-items')
  @HttpCode(201)
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  createPriceItem(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreatePriceItemDto,
  ) {
    return this.priceItems.create(tenantId, role, userId, body);
  }

  @Patch('price-items/:id')
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  updatePriceItem(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: UpdatePriceItemDto,
  ) {
    return this.priceItems.update(tenantId, role, userId, id, body);
  }

  @Get('quote-templates')
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  listQuoteTemplates(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Query('search') search?: string,
  ) {
    return this.quoteTemplates.list(tenantId, role, search);
  }

  @Post('quote-templates')
  @HttpCode(201)
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  createQuoteTemplate(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateQuoteTemplateDto,
  ) {
    return this.quoteTemplates.create(tenantId, role, userId, body);
  }

  @Patch('quote-templates/:id')
  @HvacRoles(TenantRole.OWNER, TenantRole.ADMIN, TenantRole.DISPATCHER)
  updateQuoteTemplate(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('id') id: string,
    @Body() body: UpdateQuoteTemplateDto,
  ) {
    return this.quoteTemplates.update(tenantId, role, userId, id, body);
  }

  @Post('jobs/:jobId/quotes/from-template')
  @HttpCode(201)
  applyQuoteTemplate(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @Body() body: ApplyQuoteTemplateDto,
  ) {
    return this.quoteTemplates.applyToJob(tenantId, role, userId, jobId, body.templateId);
  }

  @Get('jobs/:jobId/attachments')
  listJobAttachments(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.attachments.listForJob(tenantId, role, userId, jobId);
  }

  @Post('jobs/:jobId/attachments')
  @HttpCode(201)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 8 * 1024 * 1024 } }))
  uploadJobAttachment(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @UploadedFile() file: { buffer: Buffer },
    @Body('tag') tag: string,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('A file is required');
    }
    const normalized = tag?.toUpperCase() as HvacJobAttachmentTag;
    if (!Object.values(HvacJobAttachmentTag).includes(normalized)) {
      throw new BadRequestException('Invalid photo tag');
    }
    return this.attachments.upload(
      tenantId,
      role,
      userId,
      jobId,
      normalized,
      file.buffer,
      idempotencyKey,
    );
  }

  @Patch('jobs/:jobId/attachments/:attachmentId')
  updateJobAttachment(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @Param('attachmentId') attachmentId: string,
    @Body() body: { includeOnCustomerReport: boolean },
  ) {
    return this.attachments.updateFlags(
      tenantId,
      role,
      userId,
      jobId,
      attachmentId,
      body.includeOnCustomerReport,
    );
  }

  @Get('jobs/:jobId/attachments/:attachmentId/content')
  async jobAttachmentContent(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Param('jobId') jobId: string,
    @Param('attachmentId') attachmentId: string,
    @Query('variant') variant?: string,
  ) {
    return this.attachments.getContent(
      tenantId,
      role,
      userId,
      jobId,
      attachmentId,
      variant === 'thumb' ? 'thumb' : 'full',
    );
  }
}