import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacQuotesService } from './hvac-quotes.service';
import {
  CreateQuoteTemplateDto,
  UpdateQuoteTemplateDto,
} from '../dto/quote-templates.dto';

const OPTION_LABELS: Record<number, string> = {
  1: 'Good',
  2: 'Better',
  3: 'Best',
};

@Injectable()
export class HvacQuoteTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly quotes: HvacQuotesService,
  ) {}

  list(tenantId: string, role: TenantRole, search?: string) {
    this.access.assertOffice(role);
    const where: Prisma.HvacQuoteTemplateWhereInput = withTenant(tenantId, { active: true });
    if (search?.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { summary: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }
    return this.prisma.hvacQuoteTemplate.findMany({
      where,
      include: { lines: { orderBy: [{ optionPosition: 'asc' }, { linePosition: 'asc' }] } },
      orderBy: { name: 'asc' },
    });
  }

  async get(tenantId: string, role: TenantRole, id: string) {
    this.access.assertOffice(role);
    return this.access.findEntityOr404(() =>
      this.prisma.hvacQuoteTemplate.findFirst({
        where: withTenant(tenantId, { id }),
        include: { lines: { orderBy: [{ optionPosition: 'asc' }, { linePosition: 'asc' }] } },
      }),
    );
  }

  private async priceSnapshot(
    tenantId: string,
    priceItemId: string | null | undefined,
    fallbackDescription: string,
  ) {
    if (!priceItemId) {
      return {
        description: fallbackDescription,
        unitPriceCents: 0,
        taxable: true,
        priceItemId: null as string | null,
      };
    }
    const item = await this.prisma.hvacPriceItem.findFirst({
      where: withTenant(tenantId, { id: priceItemId, active: true }),
    });
    if (!item) throw new BadRequestException(`Price item not found: ${priceItemId}`);
    return {
      description: item.description?.trim() || item.name,
      unitPriceCents: item.unitPriceCents,
      taxable: item.taxable,
      priceItemId: item.id,
    };
  }

  async create(tenantId: string, role: TenantRole, userId: string, dto: CreateQuoteTemplateDto) {
    this.access.assertOffice(role);
    return this.prisma.$transaction(async (tx) => {
      const template = await tx.hvacQuoteTemplate.create({
        data: { tenantId, name: dto.name.trim(), summary: dto.summary?.trim() },
      });
      for (const line of dto.lines) {
        await tx.hvacQuoteTemplateLine.create({
          data: {
            tenantId,
            templateId: template.id,
            optionPosition: line.optionPosition,
            linePosition: line.linePosition,
            priceItemId: line.priceItemId,
            description: line.description,
            quantity: line.quantity,
          },
        });
      }
      await this.audit.log(
        tenantId,
        {
          actorUserId: userId,
          entity: 'HvacQuoteTemplate',
          entityId: template.id,
          action: 'create',
        },
        tx,
      );
      return tx.hvacQuoteTemplate.findUniqueOrThrow({
        where: { id: template.id },
        include: { lines: true },
      });
    });
  }

  async update(
    tenantId: string,
    role: TenantRole,
    userId: string,
    id: string,
    dto: UpdateQuoteTemplateDto,
  ) {
    this.access.assertOffice(role);
    await this.get(tenantId, role, id);
    return this.prisma.$transaction(async (tx) => {
      await tx.hvacQuoteTemplate.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.summary !== undefined ? { summary: dto.summary?.trim() } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
      });
      if (dto.lines) {
        await tx.hvacQuoteTemplateLine.deleteMany({ where: { templateId: id, tenantId } });
        for (const line of dto.lines) {
          await tx.hvacQuoteTemplateLine.create({
            data: {
              tenantId,
              templateId: id,
              optionPosition: line.optionPosition,
              linePosition: line.linePosition,
              priceItemId: line.priceItemId,
              description: line.description,
              quantity: line.quantity,
            },
          });
        }
      }
      await this.audit.log(
        tenantId,
        { actorUserId: userId, entity: 'HvacQuoteTemplate', entityId: id, action: 'update' },
        tx,
      );
      return tx.hvacQuoteTemplate.findUniqueOrThrow({
        where: { id },
        include: { lines: true },
      });
    });
  }

  async applyToJob(
    tenantId: string,
    role: TenantRole,
    userId: string,
    jobId: string,
    templateId: string,
  ) {
    this.access.assertWrite(role);
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    const template = await this.get(tenantId, role, templateId);
    if (!template.lines.length) {
      throw new BadRequestException('Template has no lines');
    }

    const quote = await this.quotes.create(tenantId, role, userId, { jobId });
    const byOption = new Map<number, typeof template.lines>();
    for (const line of template.lines) {
      const bucket = byOption.get(line.optionPosition) ?? [];
      bucket.push(line);
      byOption.set(line.optionPosition, bucket);
    }

    for (const [position, lines] of [...byOption.entries()].sort((a, b) => a[0] - b[0])) {
      const quoteLines: {
        description: string;
        quantity: number;
        unitPriceCents: number;
        taxable: boolean;
        priceItemId?: string;
      }[] = [];
      for (const line of lines.sort((a, b) => a.linePosition - b.linePosition)) {
        const snap = await this.priceSnapshot(tenantId, line.priceItemId, line.description);
        quoteLines.push({
          description: snap.description,
          quantity: Number(line.quantity),
          unitPriceCents: snap.unitPriceCents,
          taxable: snap.taxable,
          priceItemId: snap.priceItemId ?? undefined,
        });
      }
      await this.quotes.upsertOption(tenantId, role, userId, quote.id, {
        position,
        name: OPTION_LABELS[position] ?? `Option ${position}`,
        summary: template.summary ?? undefined,
        lines: quoteLines,
      });
    }

    await this.audit.log(tenantId, {
      actorUserId: userId,
      entity: 'HvacQuote',
      entityId: quote.id,
      action: 'apply_template',
      detail: { templateId, jobId },
    });

    return this.quotes.get(tenantId, role, userId, quote.id);
  }
}