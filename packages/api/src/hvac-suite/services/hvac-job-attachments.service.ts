import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { HvacJobAttachmentTag, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacUploadStorageService } from './hvac-upload-storage.service';
import { HvacIdempotencyService } from './hvac-idempotency.service';

const MAX_ATTACHMENTS_PER_JOB = 25;

@Injectable()
export class HvacJobAttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly storage: HvacUploadStorageService,
    private readonly idempotency: HvacIdempotencyService,
  ) {}

  async listForJob(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacJobAttachment.findMany({
      where: withTenant(tenantId, { jobId }),
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    tag: HvacJobAttachmentTag,
    buffer: Buffer,
    idempotencyKey?: string,
  ) {
    const result = await this.idempotency.replay(
      tenantId,
      userId,
      idempotencyKey,
      'job-attachment-upload',
      async () => {
      this.access.assertWrite(role);
      await this.access.assertJobAccess(tenantId, jobId, userId, role);
      const count = await this.prisma.hvacJobAttachment.count({
        where: withTenant(tenantId, { jobId }),
      });
      if (count >= MAX_ATTACHMENTS_PER_JOB) {
        throw new BadRequestException('Maximum attachment count reached for this job');
      }

      const saved = await this.storage.saveJobUpload(tenantId, buffer);
      const row = await this.prisma.hvacJobAttachment.create({
        data: {
          tenantId,
          jobId,
          uploadedByUserId: userId,
          tag,
          kind: saved.kind,
          storedName: saved.storedName,
          thumbStoredName: saved.thumbStoredName,
          mimeType: saved.mimeType,
          byteSize: saved.byteSize,
          width: saved.width,
          height: saved.height,
        },
      });
      await this.audit.log(tenantId, {
        actorUserId: userId,
        entity: 'HvacJob',
        entityId: jobId,
        action: 'attachment_upload',
        detail: { attachmentId: row.id, tag },
      });
      return { statusCode: 201, body: row };
      },
    );
    return result.body;
  }

  async updateFlags(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    attachmentId: string,
    includeOnCustomerReport: boolean,
  ) {
    this.access.assertWrite(role);
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    const row = await this.access.findEntityOr404(() =>
      this.prisma.hvacJobAttachment.findFirst({
        where: withTenant(tenantId, { id: attachmentId, jobId }),
      }),
    );
    return this.prisma.hvacJobAttachment.update({
      where: { id: row.id },
      data: { includeOnCustomerReport },
    });
  }

  async getContent(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    attachmentId: string,
    variant: 'full' | 'thumb',
  ) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    const row = await this.access.findEntityOr404(() =>
      this.prisma.hvacJobAttachment.findFirst({
        where: withTenant(tenantId, { id: attachmentId, jobId }),
      }),
    );
    const name =
      variant === 'thumb' && row.thumbStoredName ? row.thumbStoredName : row.storedName;
    if (variant === 'thumb' && !row.thumbStoredName) {
      throw new NotFoundException();
    }
    const data = await this.storage.readFile(tenantId, name);
    return new StreamableFile(data, { type: row.mimeType });
  }

  private hashReportToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  async getPublicContent(reportToken: string, attachmentId: string, variant: 'full' | 'thumb') {
    const report = await this.prisma.hvacReport.findFirst({
      where: {
        reportTokenHash: this.hashReportToken(reportToken),
        reportTokenExpiresAt: { gt: new Date() },
        status: 'FINAL',
      },
    });
    if (!report) throw new NotFoundException();

    const row = await this.prisma.hvacJobAttachment.findFirst({
      where: {
        id: attachmentId,
        jobId: report.jobId,
        tenantId: report.tenantId,
        includeOnCustomerReport: true,
      },
    });
    if (!row) throw new NotFoundException();

    const name =
      variant === 'thumb' && row.thumbStoredName ? row.thumbStoredName : row.storedName;
    const data = await this.storage.readFile(report.tenantId, name);
    return new StreamableFile(data, { type: row.mimeType });
  }
}