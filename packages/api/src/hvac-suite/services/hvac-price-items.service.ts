import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { CreatePriceItemDto, UpdatePriceItemDto } from '../dto/price-items.dto';
import { parsePriceBookCsv, serializePriceBookCsv } from '../price-csv.util';

@Injectable()
export class HvacPriceItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
  ) {}

  list(tenantId: string, role: TenantRole, opts?: { search?: string; includeArchived?: boolean }) {
    if (role === 'TECHNICIAN') {
      // Technicians may read prices when building on-site quotes; not the price book admin UI.
    }
    const where: Prisma.HvacPriceItemWhereInput = withTenant(tenantId, {});
    if (!opts?.includeArchived) where.active = true;
    if (opts?.search?.trim()) {
      const q = opts.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.hvacPriceItem.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  create(tenantId: string, role: TenantRole, userId: string, dto: CreatePriceItemDto) {
    this.access.assertOffice(role);
    return this.prisma.hvacPriceItem.create({ data: { tenantId, ...dto } });
  }

  async update(
    tenantId: string,
    role: TenantRole,
    userId: string,
    id: string,
    dto: UpdatePriceItemDto,
  ) {
    this.access.assertOffice(role);
    await this.access.findEntityOr404(() =>
      this.prisma.hvacPriceItem.findFirst({ where: withTenant(tenantId, { id }) }),
    );
    return this.prisma.hvacPriceItem.update({ where: { id }, data: dto });
  }

  async exportCsv(tenantId: string, role: TenantRole) {
    this.access.assertOffice(role);
    const items = await this.list(tenantId, role, { includeArchived: true });
    return serializePriceBookCsv(items);
  }

  validateImport(tenantId: string, role: TenantRole, csvText: string) {
    this.access.assertOffice(role);
    void tenantId;
    return parsePriceBookCsv(csvText);
  }

  async commitImport(
    tenantId: string,
    role: TenantRole,
    userId: string,
    csvText: string,
    mode: 'append' | 'replace' = 'append',
  ) {
    this.access.assertOffice(role);
    const parsed = parsePriceBookCsv(csvText);
    if (parsed.errors.length) {
      throw new BadRequestException({ message: 'CSV has validation errors', errors: parsed.errors });
    }
  return this.prisma.$transaction(async (tx) => {
      if (mode === 'replace') {
        await tx.hvacPriceItem.updateMany({
          where: { tenantId, active: true },
          data: { active: false },
        });
      }
      const created: Awaited<ReturnType<typeof tx.hvacPriceItem.create>>[] = [];
      for (const row of parsed.rows) {
        const item = await tx.hvacPriceItem.create({
          data: {
            tenantId,
            code: row.code,
            name: row.name,
            description: row.description,
            category: row.category,
            kind: row.kind,
            unitCostCents: row.unitCostCents,
            unitPriceCents: row.unitPriceCents,
            taxable: row.taxable,
          },
        });
        created.push(item);
      }
      await this.audit.log(
        tenantId,
        {
          actorUserId: userId,
          entity: 'HvacPriceItem',
          entityId: tenantId,
          action: 'import_csv',
          detail: { count: created.length, mode },
        },
        tx,
      );
      return { imported: created.length, items: created };
    });
  }
}