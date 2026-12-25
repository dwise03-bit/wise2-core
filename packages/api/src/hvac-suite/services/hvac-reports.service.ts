import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { HvacQuoteStatus, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { publicCustomerLabel } from '../public-payload.util';
import { buildPublicReportView, type ReadingSetRow } from '../public-report-payload';
import { SaveHvacReportDto, ShareReportDto } from '../dto/reports.dto';
import { HvacNumberingService } from './numbering.service';

@Injectable()
export class HvacReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly numbering: HvacNumberingService,
  ) {}

  hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async buildSnapshot(tenantId: string, jobId: string) {
    const settings = await this.numbering.ensureSettings(tenantId);
    const readingSets = await this.prisma.hvacReadingSet.findMany({
      where: withTenant(tenantId, { jobId }),
      include: { checks: true },
      orderBy: { capturedAt: 'asc' },
    });

    const quote = await this.prisma.hvacQuote.findFirst({
      where: withTenant(tenantId, { jobId, status: HvacQuoteStatus.APPROVED }),
      include: {
        options: { where: { selected: true } },
        approval: true,
      },
      orderBy: { decidedAt: 'desc' },
    });
    const selected = quote?.options[0];

    const invoice = await this.prisma.hvacInvoice.findFirst({
      where: withTenant(tenantId, { jobId }),
      orderBy: { createdAt: 'desc' },
    });

    const job = await this.prisma.hvacJob.findFirst({
      where: withTenant(tenantId, { id: jobId }),
      select: { readingComparisonJson: true },
    });

    const reportPhotos = await this.prisma.hvacJobAttachment.findMany({
      where: withTenant(tenantId, { jobId, includeOnCustomerReport: true }),
      select: { id: true, tag: true, kind: true, mimeType: true, thumbStoredName: true },
      orderBy: { createdAt: 'asc' },
    });

    return {
      company: {
        displayName: settings.displayName,
        phone: settings.phone,
        address: settings.address,
        email: settings.email,
        licenseNumber: settings.licenseNumber,
      },
      readingComparison: job?.readingComparisonJson ?? null,
      reportPhotos,
      readings: readingSets,
      approvedWork: selected
        ? { optionName: selected.name, totalCents: selected.totalCents }
        : quote?.approval
          ? { optionName: 'Approved option', totalCents: undefined }
          : null,
      invoice: invoice
        ? {
            invoiceNumber: invoice.invoiceNumber,
            status: invoice.status,
            totalCents: invoice.totalCents,
            paidCents: invoice.paidCents,
          }
        : null,
      timeZone: settings.timeZone ?? 'America/New_York',
    };
  }

  async getForJob(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacReport.findFirst({ where: withTenant(tenantId, { jobId }) });
  }

  async save(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    dto: SaveHvacReportDto,
  ) {
    this.access.assertWrite(role);
    await this.access.assertJobAccess(tenantId, jobId, userId, role);

    const job = await this.prisma.hvacJob.findFirst({
      where: withTenant(tenantId, { id: jobId }),
      include: { customer: true },
    });
    if (!job) throw new BadRequestException('Job not found');

    const snapshotExtras = await this.buildSnapshot(tenantId, jobId);
    const snapshotJson = {
      ...snapshotExtras,
      jobNumber: job.jobNumber,
      customerName: publicCustomerLabel(job.customer),
      ...(dto.snapshotJson ?? {}),
    };

    return this.prisma.hvacReport.upsert({
      where: { jobId },
      create: {
        tenantId,
        jobId,
        customerSummary: dto.customerSummary ?? '',
        recommendations: dto.recommendations ?? '',
        snapshotJson,
        status: dto.finalize ? 'FINAL' : 'DRAFT',
        finalizedAt: dto.finalize ? new Date() : null,
      },
      update: {
        customerSummary: dto.customerSummary,
        recommendations: dto.recommendations,
        snapshotJson,
        ...(dto.finalize
          ? { status: 'FINAL', finalizedAt: new Date() }
          : { status: 'DRAFT', finalizedAt: null }),
      },
    });
  }

  async createShareLink(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    dto: ShareReportDto,
  ) {
    this.access.assertWrite(role);
    const report = await this.getForJob(tenantId, role, userId, jobId);
    if (!report || report.status !== 'FINAL') {
      throw new BadRequestException('Finalize the report before sharing');
    }
    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(dto.expiresAt);
    await this.prisma.hvacReport.update({
      where: { jobId },
      data: { reportTokenHash: tokenHash, reportTokenExpiresAt: expiresAt },
    });
    return { token, expiresAt };
  }

  async getPublicReport(token: string) {
    const tokenHash = this.hashToken(token);
    const report = await this.prisma.hvacReport.findFirst({
      where: {
        reportTokenHash: tokenHash,
        reportTokenExpiresAt: { gt: new Date() },
        status: 'FINAL',
      },
      include: {
        job: {
          include: {
            customer: true,
          },
        },
      },
    });
    if (!report) throw new BadRequestException('Invalid or expired report link');

    const snap = (report.snapshotJson ?? {}) as Record<string, unknown>;
    const timeZone =
      (typeof snap.timeZone === 'string' && snap.timeZone) || 'America/New_York';
    const readingSets = Array.isArray(snap.readings)
      ? (snap.readings as ReadingSetRow[])
      : [];

    const serviceDate = report.finalizedAt
      ? new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium' }).format(
          report.finalizedAt,
        )
      : null;

    const customerName =
      (typeof snap.customerName === 'string' && snap.customerName) ||
      publicCustomerLabel(report.job.customer);

    const photos = Array.isArray(snap.reportPhotos)
      ? (snap.reportPhotos as { id: string; tag: string }[]).map((p) => ({
          id: p.id,
          tag: p.tag,
          thumbUrl: `/api/hvac-suite/public/report/${token}/attachments/${p.id}?variant=thumb`,
          fullUrl: `/api/hvac-suite/public/report/${token}/attachments/${p.id}`,
        }))
      : [];

    return {
      ...buildPublicReportView({
      jobNumber: report.job.jobNumber,
      customerName: customerName || null,
      serviceDate,
      customerSummary: report.customerSummary,
      recommendations: report.recommendations,
      company:
        snap.company && typeof snap.company === 'object'
          ? (snap.company as {
              displayName?: string;
              phone?: string;
              address?: string;
              email?: string;
              licenseNumber?: string;
            })
          : null,
      readingSets,
      approvedWork:
        snap.approvedWork && typeof snap.approvedWork === 'object'
          ? (snap.approvedWork as { optionName?: string; totalCents?: number })
          : null,
      invoice:
        snap.invoice && typeof snap.invoice === 'object'
          ? (snap.invoice as {
              invoiceNumber?: number;
              status?: string;
              totalCents?: number;
              paidCents?: number;
            })
          : null,
      timeZone,
      }),
      readingComparison: snap.readingComparison ?? null,
      photos,
    };
  }
}