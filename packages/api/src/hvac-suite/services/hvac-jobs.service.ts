import { Injectable } from '@nestjs/common';
import { HvacJobStatus, Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacNumberingService } from './numbering.service';
import { assertJobStatusTransition } from '../job-transitions';
import { CreateHvacJobDto, UpdateHvacJobDto } from '../dto/jobs.dto';

@Injectable()
export class HvacJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly numbering: HvacNumberingService,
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

  async update(
    tenantId: string,
    role: TenantRole,
    userId: string,
    id: string,
    dto: UpdateHvacJobDto,
  ) {
    const existing = await this.get(tenantId, role, userId, id);
    if (dto.status) {
      this.access.assertWrite(role);
      assertJobStatusTransition(existing.status, dto.status);
      if (role === 'TECHNICIAN' && dto.status !== existing.status) {
        const techAllowed: HvacJobStatus[] = [
          'EN_ROUTE',
          'ON_SITE',
          'DIAGNOSING',
          'IN_REPAIR',
          'COMPLETED',
        ];
        if (!techAllowed.includes(dto.status)) {
          this.access.assertOffice(role);
        }
      }
    }

    if (dto.assignedUserId !== undefined || dto.officeNotes !== undefined) {
      this.access.assertOffice(role);
    }

    return this.prisma.hvacJob.update({
      where: { id },
      data: {
        ...(dto.equipmentId !== undefined ? { equipmentId: dto.equipmentId } : {}),
        ...(dto.assignedUserId !== undefined ? { assignedUserId: dto.assignedUserId } : {}),
        ...(dto.scheduledStart ? { scheduledStart: new Date(dto.scheduledStart) } : {}),
        ...(dto.scheduledEnd !== undefined
          ? { scheduledEnd: dto.scheduledEnd ? new Date(dto.scheduledEnd) : null }
          : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.complaint ? { complaint: dto.complaint } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.officeNotes !== undefined ? { officeNotes: dto.officeNotes } : {}),
        ...(dto.techNotes !== undefined ? { techNotes: dto.techNotes } : {}),
      },
    });
  }
}