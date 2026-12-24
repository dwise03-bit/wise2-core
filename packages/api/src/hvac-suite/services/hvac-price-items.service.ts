import { Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { CreatePriceItemDto, UpdatePriceItemDto } from '../dto/price-items.dto';

@Injectable()
export class HvacPriceItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
  ) {}

  list(tenantId: string) {
    return this.prisma.hvacPriceItem.findMany({
      where: withTenant(tenantId, { active: true }),
      orderBy: { name: 'asc' },
    });
  }

  create(tenantId: string, role: TenantRole, dto: CreatePriceItemDto) {
    this.access.assertOffice(role);
    return this.prisma.hvacPriceItem.create({ data: { tenantId, ...dto } });
  }

  async update(tenantId: string, role: TenantRole, id: string, dto: UpdatePriceItemDto) {
    this.access.assertOffice(role);
    await this.access.findEntityOr404(() =>
      this.prisma.hvacPriceItem.findFirst({ where: withTenant(tenantId, { id }) }),
    );
    return this.prisma.hvacPriceItem.update({ where: { id }, data: dto });
  }
}