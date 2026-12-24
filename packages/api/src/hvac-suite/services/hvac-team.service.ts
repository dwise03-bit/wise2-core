import { Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';

const FIELD_ROLES: TenantRole[] = [
  TenantRole.TECHNICIAN,
  TenantRole.DISPATCHER,
  TenantRole.ADMIN,
  TenantRole.OWNER,
];

@Injectable()
export class HvacTeamService {
  constructor(private readonly prisma: PrismaService) {}

  async listAssignable(tenantId: string) {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { tenantId, role: { in: FIELD_ROLES } },
      orderBy: { createdAt: 'asc' },
    });
    const userIds = memberships.map((m) => m.userId);
    const users =
      userIds.length > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true },
          })
        : [];
    const byId = new Map(users.map((u) => [u.id, u]));

    return memberships.map((m) => {
      const user = byId.get(m.userId);
      const name =
        user?.name?.trim() ||
        (user?.email ? user.email.split('@')[0] : null) ||
        `Technician ${m.userId.slice(0, 8)}`;
      return {
        userId: m.userId,
        role: m.role,
        displayName: name,
        email: user?.email ?? null,
      };
    });
  }
}