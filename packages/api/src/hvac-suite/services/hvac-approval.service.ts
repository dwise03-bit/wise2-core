import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import {
  CreateApprovalLinkDto,
  PublicApprovalDto,
  StaffApprovalDto,
} from '../dto/approval.dto';
import { publicCustomerLabel, publicLocationSummary } from '../public-payload.util';
import { validateSignaturePng } from '../signature.util';

@Injectable()
export class HvacApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
  ) {}

  hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  async createLink(
    tenantId: string,
    role: TenantRole,
    userId: string,
    quoteId: string,
    dto: CreateApprovalLinkDto,
  ) {
    this.access.assertWrite(role);
    const quote = await this.access.findEntityOr404(() =>
      this.prisma.hvacQuote.findFirst({
        where: withTenant(tenantId, { id: quoteId }),
      }),
    );
    if (quote.lockedAt) {
      throw new BadRequestException('Quote already locked');
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(dto.expiresAt);

    const link = await this.prisma.hvacApprovalLink.create({
      data: {
        tenantId,
        quoteId,
        tokenHash,
        expiresAt,
      },
    });

    await this.audit.log(tenantId, {
      actorUserId: userId,
      entity: 'HvacApprovalLink',
      entityId: link.id,
      action: 'create',
    });

    return { linkId: link.id, token, expiresAt };
  }

  private async resolveLink(token: string) {
    const tokenHash = this.hashToken(token);
    const link = await this.prisma.hvacApprovalLink.findUnique({
      where: { tokenHash },
      include: {
        quote: {
          include: {
            options: { include: { lines: true }, orderBy: { position: 'asc' } },
            job: { include: { customer: true, location: true } },
          },
        },
      },
    });
    if (!link || link.revokedAt) return null;
    if (link.expiresAt < new Date() || link.usedAt) return null;
    return link;
  }

  async getPublicApproval(token: string) {
    const link = await this.resolveLink(token);
    if (!link) {
      throw new BadRequestException('Invalid or expired approval link');
    }
    const { quote } = link;
    const settings = await this.prisma.hvacCompanySettings.findUnique({
      where: { tenantId: quote.tenantId },
    });
    return {
      quoteId: quote.id,
      quoteNumber: quote.quoteNumber,
      status: quote.status,
      options: quote.options.map((o) => ({
        id: o.id,
        name: o.name,
        summary: o.summary,
        subtotalCents: o.subtotalCents,
        taxCents: o.taxCents,
        totalCents: o.totalCents,
        lines: o.lines.map((line) => ({
          description: line.description,
          quantity: Number(line.quantity),
          unitPriceCents: line.unitPriceCents,
          taxable: line.taxable,
          lineTotalCents: line.lineTotalCents,
        })),
      })),
      customerName: publicCustomerLabel(quote.job.customer),
      serviceAddressSummary: publicLocationSummary(quote.job.location),
      company: settings
        ? {
            displayName: settings.displayName,
            phone: settings.phone,
            address: settings.address,
            paymentTermsText: settings.paymentTermsText,
          }
        : null,
      expiresAt: link.expiresAt,
    };
  }

  async submitPublic(token: string, dto: PublicApprovalDto, ip?: string) {
    const link = await this.resolveLink(token);
    if (!link) {
      throw new BadRequestException('Invalid or expired approval link');
    }
    return this.recordDecision({
      tenantId: link.tenantId,
      quoteId: link.quoteId,
      optionId: dto.optionId,
      decision: dto.decision,
      signerName: dto.signerName,
      signaturePng: dto.signaturePng,
      method: 'LINK',
      ip,
      tokenId: link.id,
      linkId: link.id,
    });
  }

  async submitOnDevice(
    tenantId: string,
    role: TenantRole,
    userId: string,
    quoteId: string,
    dto: StaffApprovalDto,
  ) {
    this.access.assertWrite(role);
    return this.recordDecision({
      tenantId,
      quoteId,
      optionId: dto.optionId,
      decision: dto.decision,
      signerName: dto.signerName,
      signaturePng: dto.signaturePng,
      method: 'ON_DEVICE',
      actorUserId: userId,
    });
  }

  private async recordDecision(input: {
    tenantId: string;
    quoteId: string;
    optionId: string;
    decision: 'APPROVED' | 'DECLINED';
    signerName: string;
    signaturePng: string;
    method: 'ON_DEVICE' | 'LINK';
    actorUserId?: string;
    ip?: string;
    tokenId?: string;
    linkId?: string;
  }) {
    const signature = validateSignaturePng(input.signaturePng);
    const ipHash = input.ip ? createHash('sha256').update(input.ip).digest('hex') : null;

    return this.prisma.$transaction(async (tx) => {
      const quote = await tx.hvacQuote.findFirst({
        where: withTenant(input.tenantId, { id: input.quoteId }),
        include: { approval: true, options: true },
      });
      if (!quote) throw new BadRequestException('Quote not found');
      if (quote.approval || quote.lockedAt) {
        throw new BadRequestException('Quote already has a decision');
      }
      const option = quote.options.find((o) => o.id === input.optionId);
      if (!option) throw new BadRequestException('Option not found');

      const approval = await tx.hvacApproval.create({
        data: {
          tenantId: input.tenantId,
          quoteId: input.quoteId,
          optionId: input.optionId,
          decision: input.decision,
          signerName: input.signerName,
          signaturePng: signature,
          signedAt: new Date(),
          method: input.method,
          ipHash,
          tokenId: input.tokenId,
        },
      });

      const lockedAt = new Date();
      await tx.hvacQuote.update({
        where: { id: input.quoteId },
        data: {
          lockedAt,
          decidedAt: lockedAt,
          status: input.decision === 'APPROVED' ? 'APPROVED' : 'DECLINED',
        },
      });

      await tx.hvacQuoteOption.updateMany({
        where: { quoteId: input.quoteId },
        data: { selected: false },
      });
      if (input.decision === 'APPROVED') {
        await tx.hvacQuoteOption.update({
          where: { id: input.optionId },
          data: { selected: true },
        });
        await tx.hvacJob.update({
          where: { id: quote.jobId },
          data: { status: 'APPROVED' },
        });
      }

      if (input.linkId) {
        await tx.hvacApprovalLink.update({
          where: { id: input.linkId },
          data: { usedAt: lockedAt },
        });
      }

      await this.audit.log(
        input.tenantId,
        {
          actorUserId: input.actorUserId,
          entity: 'HvacApproval',
          entityId: approval.id,
          action: input.decision,
        },
        tx,
      );

      return approval;
    });
  }
}