import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type CounterField = 'nextJobNumber' | 'nextQuoteNumber' | 'nextInvoiceNumber';

@Injectable()
export class HvacNumberingService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureSettings(tenantId: string) {
    return this.prisma.hvacCompanySettings.upsert({
      where: { tenantId },
      create: { tenantId },
      update: {},
    });
  }

  private async allocateInt(
    tenantId: string,
    field: CounterField,
    tx: Prisma.TransactionClient,
  ): Promise<number> {
    await this.ensureSettingsInTx(tenantId, tx);
    const updated = await tx.hvacCompanySettings.update({
      where: { tenantId },
      data: { [field]: { increment: 1 } },
      select: { [field]: true },
    });
    const value = updated[field] as number;
    return value - 1;
  }

  private async ensureSettingsInTx(tenantId: string, tx: Prisma.TransactionClient) {
    await tx.hvacCompanySettings.upsert({
      where: { tenantId },
      create: { tenantId },
      update: {},
    });
  }

  async allocateJobNumber(tenantId: string, tx?: Prisma.TransactionClient): Promise<number> {
    if (tx) return this.allocateInt(tenantId, 'nextJobNumber', tx);
    return this.prisma.$transaction((inner) => this.allocateJobNumber(tenantId, inner));
  }

  async allocateQuoteNumber(tenantId: string, tx?: Prisma.TransactionClient): Promise<number> {
    if (tx) return this.allocateInt(tenantId, 'nextQuoteNumber', tx);
    return this.prisma.$transaction((inner) => this.allocateQuoteNumber(tenantId, inner));
  }

  async allocateInvoiceNumber(
    tenantId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<{ numeric: number; display: string }> {
    const run = async (inner: Prisma.TransactionClient) => {
      const n = await this.allocateInt(tenantId, 'nextInvoiceNumber', inner);
      const settings = await inner.hvacCompanySettings.findUnique({
        where: { tenantId },
        select: { invoicePrefix: true },
      });
      if (!settings) throw new NotFoundException();
      return { numeric: n, display: `${settings.invoicePrefix}-${n}` };
    };
    if (tx) return run(tx);
    return this.prisma.$transaction(run);
  }
}