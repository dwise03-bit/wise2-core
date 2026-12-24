import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacNumberingService } from './numbering.service';
import { sumQuoteOption } from '../quote-totals';
import {
  CreateHvacQuoteDto,
  UpdateHvacQuoteDto,
  UpsertQuoteLineDto,
  UpsertQuoteOptionDto,
} from '../dto/quotes.dto';

@Injectable()
export class HvacQuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly numbering: HvacNumberingService,
  ) {}

  async listForJob(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacQuote.findMany({
      where: withTenant(tenantId, { jobId }),
      include: { options: { include: { lines: true } }, approval: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(tenantId: string, role: TenantRole, userId: string, quoteId: string) {
    const quote = await this.access.findEntityOr404(() =>
      this.prisma.hvacQuote.findFirst({
        where: withTenant(tenantId, { id: quoteId }),
        include: {
          job: true,
          options: { include: { lines: true }, orderBy: { position: 'asc' } },
          approval: true,
        },
      }),
    );
    await this.access.assertJobAccess(tenantId, quote.jobId, userId, role);
    return quote;
  }

  async create(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacQuoteDto,
  ) {
    this.access.assertWrite(role);
    await this.access.assertJobAccess(tenantId, dto.jobId, userId, role);

    return this.prisma.$transaction(async (tx) => {
      const quoteNumber = await this.numbering.allocateQuoteNumber(tenantId, tx);
      const quote = await tx.hvacQuote.create({
        data: {
          tenantId,
          jobId: dto.jobId,
          quoteNumber,
          notes: dto.notes,
        },
      });
      await this.audit.log(
        tenantId,
        { actorUserId: userId, entity: 'HvacQuote', entityId: quote.id, action: 'create' },
        tx,
      );
      return quote;
    });
  }

  private assertUnlocked(quote: { lockedAt: Date | null; status: string }) {
    if (quote.lockedAt) {
      throw new BadRequestException('Quote is locked');
    }
    if (quote.status === 'APPROVED' || quote.status === 'DECLINED') {
      throw new BadRequestException('Quote is finalized');
    }
  }

  async recalcOption(tenantId: string, optionId: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;
    const settings = await this.numbering.ensureSettings(tenantId);
    const option = await client.hvacQuoteOption.findFirst({
      where: withTenant(tenantId, { id: optionId }),
      include: { lines: true },
    });
    if (!option) throw new BadRequestException('Option not found');

    const totals = sumQuoteOption(
      option.lines.map((l) => ({
        quantity: l.quantity,
        unitPriceCents: l.unitPriceCents,
        taxable: l.taxable,
      })),
      settings.taxRateBps,
    );

    for (let i = 0; i < option.lines.length; i += 1) {
      const line = option.lines[i];
      const lineTotal = totals.lineTotals[i];
      await client.hvacQuoteLine.update({
        where: { id: line.id },
        data: { lineTotalCents: lineTotal },
      });
    }

    return client.hvacQuoteOption.update({
      where: { id: optionId },
      data: {
        subtotalCents: totals.subtotalCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
      },
      include: { lines: true },
    });
  }

  async upsertOption(
    tenantId: string,
    role: TenantRole,
    userId: string,
    quoteId: string,
    dto: UpsertQuoteOptionDto,
  ) {
    this.access.assertWrite(role);
    const quote = await this.get(tenantId, role, userId, quoteId);
    this.assertUnlocked(quote);

    return this.prisma.$transaction(async (tx) => {
      const option = dto.id
        ? await tx.hvacQuoteOption.update({
            where: { id: dto.id },
            data: { name: dto.name, summary: dto.summary, position: dto.position },
          })
        : await tx.hvacQuoteOption.create({
            data: {
              tenantId,
              quoteId,
              position: dto.position,
              name: dto.name,
              summary: dto.summary,
            },
          });

      if (dto.lines) {
        if (dto.id) {
          const keepIds = new Set(
            dto.lines.map((l) => l.id).filter((id): id is string => Boolean(id)),
          );
          const existing = await tx.hvacQuoteLine.findMany({
            where: withTenant(tenantId, { optionId: option.id }),
          });
          for (const row of existing) {
            if (!keepIds.has(row.id)) {
              await tx.hvacQuoteLine.delete({ where: { id: row.id } });
            }
          }
        }
        for (const line of dto.lines) {
          await this.upsertLine(tenantId, option.id, line, tx);
        }
      }
      return this.recalcOption(tenantId, option.id, tx);
    });
  }

  private async upsertLine(
    tenantId: string,
    optionId: string,
    line: UpsertQuoteLineDto,
    tx: Prisma.TransactionClient,
  ) {
    const qty = line.quantity;
    const lineTotal = Math.round(Number(qty) * line.unitPriceCents);
    if (line.id) {
      return tx.hvacQuoteLine.update({
        where: { id: line.id },
        data: {
          description: line.description,
          quantity: qty,
          unitPriceCents: line.unitPriceCents,
          lineTotalCents: lineTotal,
          taxable: line.taxable ?? true,
          priceItemId: line.priceItemId,
        },
      });
    }
    return tx.hvacQuoteLine.create({
      data: {
        tenantId,
        optionId,
        description: line.description,
        quantity: qty,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: lineTotal,
        taxable: line.taxable ?? true,
        priceItemId: line.priceItemId,
      },
    });
  }

  async present(tenantId: string, role: TenantRole, userId: string, quoteId: string) {
    this.access.assertWrite(role);
    const quote = await this.get(tenantId, role, userId, quoteId);
    this.assertUnlocked(quote);
    return this.prisma.hvacQuote.update({
      where: { id: quoteId },
      data: { status: 'PRESENTED', presentedAt: new Date() },
    });
  }

  async updateMeta(
    tenantId: string,
    role: TenantRole,
    userId: string,
    quoteId: string,
    dto: UpdateHvacQuoteDto,
  ) {
    this.access.assertWrite(role);
    const quote = await this.get(tenantId, role, userId, quoteId);
    this.assertUnlocked(quote);
    return this.prisma.hvacQuote.update({
      where: { id: quoteId },
      data: { notes: dto.notes },
    });
  }
}