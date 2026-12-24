import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';

@Injectable()
export class HvacAccessService {
  constructor(private readonly prisma: PrismaService) {}

  assertWrite(role: TenantRole): void {
    if (role === 'VIEWER') {
      throw new ForbiddenException('Read-only access');
    }
  }

  assertOffice(role: TenantRole): void {
    if (role !== 'OWNER' && role !== 'ADMIN' && role !== 'DISPATCHER') {
      throw new ForbiddenException('Office role required');
    }
  }

  assertAdmin(role: TenantRole): void {
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Owner or admin role required');
    }
  }

  async getJobForTenant(tenantId: string, jobId: string) {
    const job = await this.prisma.hvacJob.findFirst({
      where: withTenant(tenantId, { id: jobId }),
    });
    if (!job) {
      throw new NotFoundException();
    }
    return job;
  }

  async assertJobAccess(
    tenantId: string,
    jobId: string,
    userId: string,
    role: TenantRole,
  ): Promise<void> {
    const job = await this.getJobForTenant(tenantId, jobId);
    if (role === 'TECHNICIAN' && job.assignedUserId !== userId) {
      throw new NotFoundException();
    }
  }

  async findEntityOr404<T>(
    finder: () => Promise<T | null>,
  ): Promise<T> {
    const row = await finder();
    if (!row) throw new NotFoundException();
    return row;
  }
}