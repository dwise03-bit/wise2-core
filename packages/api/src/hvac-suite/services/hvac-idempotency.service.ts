import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';

@Injectable()
export class HvacIdempotencyService {
  constructor(private readonly prisma: PrismaService) {}

  async replay<T>(
    tenantId: string,
    userId: string,
    idempotencyKey: string | undefined,
    operation: string,
    run: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<{ replayed: boolean; statusCode: number; body: T }> {
    if (!idempotencyKey?.trim()) {
      const result = await run();
      return { replayed: false, ...result };
    }

    const key = idempotencyKey.trim();
    const existing = await this.prisma.hvacSyncIdempotency.findFirst({
      where: withTenant(tenantId, { userId, idempotencyKey: key }),
    });
    if (existing) {
      return {
        replayed: true,
        statusCode: existing.statusCode,
        body: existing.responseJson as T,
      };
    }

    const result = await run();
    await this.prisma.hvacSyncIdempotency.create({
      data: {
        tenantId,
        userId,
        idempotencyKey: key,
        operation,
        statusCode: result.statusCode,
        responseJson: result.body as Prisma.InputJsonValue,
      },
    });
    return { replayed: false, ...result };
  }
}