import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { publicReportJobSlice } from '../public-payload.util';
import { SaveHvacReportDto, ShareReportDto } from '../dto/reports.dto';

@Injectable()
export class HvacReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
  ) {}

  hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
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

    const job = await this.access.getJobForTenant(tenantId, jobId);
    const readingSets = await this.prisma.hvacReadingSet.findMany({
      where: withTenant(tenantId, { jobId }),
      include: { checks: true },
      orderBy: { capturedAt: 'desc' },
      take: 5,
    });

    const snapshotJson = {
      job,
      readings: readingSets,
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
            location: true,
            equipment: true,
          },
        },
      },
    });
    if (!report) throw new BadRequestException('Invalid or expired report link');
    const snap = report.snapshotJson as Record<string, unknown> | null;
    return {
      customerSummary: report.customerSummary,
      recommendations: report.recommendations,
      snapshot: snap,
      job: publicReportJobSlice(report.job),
      company: snap && typeof snap === 'object' && 'company' in snap ? snap.company : undefined,
      readings: snap && Array.isArray((snap as { readings?: unknown }).readings)
        ? (snap as { readings: unknown[] }).readings
        : undefined,
      checks: snap && Array.isArray((snap as { checks?: unknown }).checks)
        ? (snap as { checks: unknown[] }).checks
        : undefined,
      invoice: snap && typeof snap === 'object' && 'invoice' in snap ? (snap as { invoice: unknown }).invoice : undefined,
      guidanceNote:
        'Guidance only. Follow the equipment data plate and manufacturer instructions. The technician makes the final call.',
      finalizedAt: report.finalizedAt,
    };
  }
}