import { ConflictException, Injectable } from '@nestjs/common';
import { HvacJobStatus, Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacNumberingService } from './numbering.service';
import { assertJobStatusTransition } from '../job-transitions';
import { CreateHvacJobDto, UpdateHvacJobDto } from '../dto/jobs.dto';
import { HvacIdempotencyService } from './hvac-idempotency.service';

@Injectable()
export class HvacJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly numbering: HvacNumberingService,
    private readonly idempotency: HvacIdempotencyService,
  ) {}

  private jobWhere(
    tenantId: string,
    role: TenantRole,
    userId: string,
    extra?: Prisma.HvacJobWhereInput,
  ): Prisma.HvacJobWhereInput {
    const base = withTenant(tenantId, extra ?? {});
    if (role === 'TECHNICIAN') {
      return { ...base, assignedUserId: userId };
    }
    return base;
  }

  async list(
    tenantId: string,
    role: TenantRole,
    userId: string,
    status?: HvacJobStatus,
  ) {
    return this.prisma.hvacJob.findMany({
      where: this.jobWhere(tenantId, role, userId, status ? { status } : undefined),
      include: {
        customer: true,
        location: true,
        equipment: true,
      },
      orderBy: { scheduledStart: 'asc' },
      take: 200,
    });
  }

  async get(tenantId: string, role: TenantRole, userId: string, id: string) {
    await this.access.assertJobAccess(tenantId, id, userId, role);
    return this.access.findEntityOr404(() =>
      this.prisma.hvacJob.findFirst({
        where: withTenant(tenantId, { id }),
        include: {
          customer: true,
          location: true,
          equipment: true,
          readingSets: { orderBy: { capturedAt: 'desc' }, take: 20 },
          quotes: {
            include: { options: { include: { lines: true } }, approval: true },
          },
          invoice: true,
          report: true,
        },
      }),
    );
  }

  async create(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacJobDto,
  ) {
    this.access.assertOffice(role);
    return this.prisma.$transaction(async (tx) => {
      const jobNumber = await this.numbering.allocateJobNumber(tenantId, tx);
      const job = await tx.hvacJob.create({
        data: {
          tenantId,
          jobNumber,
          customerId: dto.customerId,
          locationId: dto.locationId,
          equipmentId: dto.equipmentId,
          assignedUserId: dto.assignedUserId,
          scheduledStart: new Date(dto.scheduledStart),
          scheduledEnd: dto.scheduledEnd ? new Date(dto.scheduledEnd) : null,
          jobType: dto.jobType,
          priority: dto.priority,
          complaint: dto.complaint,
          officeNotes: dto.officeNotes,
          status: dto.status ?? 'SCHEDULED',
        },
      });
      await this.audit.log(
        tenantId,
        { actorUserId: userId, entity: 'HvacJob', entityId: job.id, action: 'create' },
        tx,
      );
      return job;
    });
  }

  async timeline(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacAuditEvent.findMany({
      where: {
        tenantId,
        OR: [
          { entity: 'HvacJob', entityId: jobId },
          { detail: { path: ['jobId'], equals: jobId } },
        ],
      },
      orderBy: { at: 'asc' },
      take: 200,
    });
  }

  async update(
    tenantId: string,
    role: TenantRole,
    userId: string,
    id: string,
    dto: UpdateHvacJobDto,
    idempotencyKey?: string,
  ) {
    const { ifMatchUpdatedAt, ...patch } = dto;
    const run = async () => {
    const existing = await this.get(tenantId, role, userId, id);
    if (ifMatchUpdatedAt) {
      const expected = new Date(ifMatchUpdatedAt).getTime();
      if (existing.updatedAt.getTime() !== expected) {
        throw new ConflictException({
          code: 'STALE_JOB',
          serverUpdatedAt: existing.updatedAt.toISOString(),
        });
      }
    }
    if (patch.status) {
      this.access.assertWrite(role);
      assertJobStatusTransition(existing.status, patch.status);
      if (role === 'TECHNICIAN' && patch.status !== existing.status) {
        const techAllowed: HvacJobStatus[] = [
          'EN_ROUTE',
          'ON_SITE',
          'DIAGNOSING',
          'IN_REPAIR',
          'COMPLETED',
        ];
        if (!techAllowed.includes(patch.status)) {
          this.access.assertOffice(role);
        }
      }
    }

    if (patch.assignedUserId !== undefined || patch.officeNotes !== undefined) {
      this.access.assertOffice(role);
    }

    const updated = await this.prisma.hvacJob.update({
      where: { id },
      data: {
        ...(patch.equipmentId !== undefined ? { equipmentId: patch.equipmentId } : {}),
        ...(patch.assignedUserId !== undefined ? { assignedUserId: patch.assignedUserId } : {}),
        ...(patch.scheduledStart ? { scheduledStart: new Date(patch.scheduledStart) } : {}),
        ...(patch.scheduledEnd !== undefined
          ? { scheduledEnd: patch.scheduledEnd ? new Date(patch.scheduledEnd) : null }
          : {}),
        ...(patch.priority ? { priority: patch.priority } : {}),
        ...(patch.complaint ? { complaint: patch.complaint } : {}),
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.officeNotes !== undefined ? { officeNotes: patch.officeNotes } : {}),
        ...(patch.techNotes !== undefined ? { techNotes: patch.techNotes } : {}),
      },
    });
    if (patch.status || patch.techNotes !== undefined) {
      await this.audit.log(tenantId, {
        actorUserId: userId,
        entity: 'HvacJob',
        entityId: id,
        action: patch.status ? 'status_change' : 'tech_notes',
        detail: {
          jobId: id,
          ...(patch.status ? { status: patch.status } : {}),
        },
      });
    }
    return updated;
    };

    const replay = await this.idempotency.replay(
      tenantId,
      userId,
      idempotencyKey,
      'job-update',
      async () => ({ statusCode: 200, body: await run() }),
    );
    return replay.body;
  }
}