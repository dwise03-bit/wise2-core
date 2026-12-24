import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class HvacAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    tenantId: string,
    input: {
      actorUserId?: string | null;
      entity: string;
      entityId: string;
      action: string;
      detail?: Prisma.InputJsonValue;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx ?? this.prisma;
    return client.hvacAuditEvent.create({
      data: {
        tenantId,
        actorUserId: input.actorUserId ?? null,
        entity: input.entity,
        entityId: input.entityId,
        action: input.action,
        detail: input.detail ?? {},
      },
    });
  }
}