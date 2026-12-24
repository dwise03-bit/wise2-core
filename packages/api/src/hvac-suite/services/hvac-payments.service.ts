import { BadRequestException, Injectable } from '@nestjs/common';
import { HvacInvoiceStatus, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { RecordHvacPaymentDto } from '../dto/payments.dto';

@Injectable()
export class HvacPaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
  ) {}

  async record(
    tenantId: string,
    role: TenantRole,
    userId: string,
    invoiceId: string,
    dto: RecordHvacPaymentDto,
  ) {
    this.access.assertOffice(role);
    const invoice = await this.access.findEntityOr404(() =>
      this.prisma.hvacInvoice.findFirst({
        where: withTenant(tenantId, { id: invoiceId }),
      }),
    );
    await this.access.assertJobAccess(tenantId, invoice.jobId, userId, role);

    if (invoice.status === 'VOID') {
      throw new BadRequestException('Cannot pay void invoice');
    }
    if (invoice.status === 'DRAFT') {
      throw new BadRequestException('Mark the invoice as sent before recording payment');
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.hvacPayment.create({
        data: {
          tenantId,
          invoiceId,
          amountCents: dto.amountCents,
          method: dto.method,
          reference: dto.reference,
          receivedAt: new Date(dto.receivedAt),
          recordedByUserId: userId,
        },
      });

      const paidCents = invoice.paidCents + dto.amountCents;
      let status: HvacInvoiceStatus = invoice.status;
      if (paidCents >= invoice.totalCents) status = 'PAID';
      else if (paidCents > 0) status = 'PART_PAID';

      await tx.hvacInvoice.update({
        where: { id: invoiceId },
        data: { paidCents, status },
      });

      if (status === 'PAID') {
        await tx.hvacJob.update({
          where: { id: invoice.jobId },
          data: { status: 'PAID' },
        });
      }

      return payment;
    });
  }
}