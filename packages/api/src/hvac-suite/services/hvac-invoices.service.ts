import { BadRequestException, Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacNumberingService } from './numbering.service';
import { CreateHvacInvoiceDto } from '../dto/invoices.dto';

@Injectable()
export class HvacInvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly numbering: HvacNumberingService,
  ) {}

  async getForJob(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacInvoice.findFirst({
      where: withTenant(tenantId, { jobId }),
      include: { lines: true, payments: true },
    });
  }

  async createFromQuote(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacInvoiceDto,
  ) {
    this.access.assertOffice(role);
    await this.access.assertJobAccess(tenantId, dto.jobId, userId, role);

    const existing = await this.prisma.hvacInvoice.findFirst({
      where: withTenant(tenantId, { jobId: dto.jobId }),
    });
    if (existing) throw new BadRequestException('Invoice already exists for job');

    const quote = await this.prisma.hvacQuote.findFirst({
      where: withTenant(tenantId, { id: dto.quoteId, jobId: dto.jobId }),
      include: { options: { where: { selected: true }, include: { lines: true } } },
    });
    if (!quote || quote.status !== 'APPROVED') {
      throw new BadRequestException('Approved quote required');
    }
    const option = quote.options[0];
    if (!option) throw new BadRequestException('No selected quote option');

    return this.prisma.$transaction(async (tx) => {
      const { display } = await this.numbering.allocateInvoiceNumber(tenantId, tx);
      const invoice = await tx.hvacInvoice.create({
        data: {
          tenantId,
          jobId: dto.jobId,
          quoteId: dto.quoteId,
          invoiceNumber: display,
          status: 'DRAFT',
          issuedAt: new Date(dto.issuedAt ?? Date.now()),
          dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
          subtotalCents: option.subtotalCents,
          taxCents: option.taxCents,
          totalCents: option.totalCents,
          notes: dto.notes,
        },
      });

      await tx.hvacInvoiceLine.createMany({
        data: option.lines.map((line) => ({
          tenantId,
          invoiceId: invoice.id,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          lineTotalCents: line.lineTotalCents,
          taxable: line.taxable,
        })),
      });

      await tx.hvacJob.update({
        where: { id: dto.jobId },
        data: { status: 'INVOICED' },
      });

      return tx.hvacInvoice.findUniqueOrThrow({
        where: { id: invoice.id },
        include: { lines: true, payments: true },
      });
    });
  }

  async send(tenantId: string, role: TenantRole, userId: string, invoiceId: string) {
    this.access.assertOffice(role);
    const invoice = await this.access.findEntityOr404(() =>
      this.prisma.hvacInvoice.findFirst({ where: withTenant(tenantId, { id: invoiceId }) }),
    );
    await this.access.assertJobAccess(tenantId, invoice.jobId, userId, role);
    return this.prisma.hvacInvoice.update({
      where: { id: invoiceId },
      data: { status: 'SENT' },
    });
  }
}