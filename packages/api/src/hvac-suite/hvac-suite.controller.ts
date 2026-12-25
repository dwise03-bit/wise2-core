import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { HvacJobStatus, TenantRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { HvacRole, HvacTenantId, HvacUserId } from './decorators/hvac-suite.decorator';
import { HvacSuiteRoleGuard } from './guards/hvac-suite-role.guard';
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
  ) {
    return this.jobs.update(tenantId, role, userId, id, body);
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
  createReading(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @HvacUserId() userId: string,
    @Body() body: CreateHvacReadingSetDto,
  ) {
    return this.readings.create(tenantId, role, userId, body);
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
  listPriceItems(@HvacTenantId() tenantId: string) {
    return this.priceItems.list(tenantId);
  }

  @Post('price-items')
  createPriceItem(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Body() body: CreatePriceItemDto,
  ) {
    return this.priceItems.create(tenantId, role, body);
  }

  @Patch('price-items/:id')
  updatePriceItem(
    @HvacTenantId() tenantId: string,
    @HvacRole() role: TenantRole,
    @Param('id') id: string,
    @Body() body: UpdatePriceItemDto,
  ) {
    return this.priceItems.update(tenantId, role, id, body);
  }
}