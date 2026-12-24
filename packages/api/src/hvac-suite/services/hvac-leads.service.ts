import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LeadStatus, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacNumberingService } from './numbering.service';
import { ConvertLeadDto, CreateLeadDto } from '../dto/leads.dto';

@Injectable()
export class HvacLeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly numbering: HvacNumberingService,
  ) {}

  async create(tenantId: string, role: TenantRole, userId: string, dto: CreateLeadDto) {
    this.access.assertOffice(role);

    return this.prisma.$transaction(async (tx) => {
      let customerId: string | undefined;
      if (dto.phone?.trim() || dto.firstName || dto.lastName) {
        const customer = await tx.revenueCustomer.create({
          data: {
            tenantId,
            firstName: dto.firstName?.trim() || 'Lead',
            lastName: dto.lastName?.trim() || 'Contact',
            phone: dto.phone?.trim() || undefined,
            email: dto.email?.trim() || undefined,
          },
        });
        customerId = customer.id;
      }

      const lead = await tx.lead.create({
        data: {
          tenantId,
          customerId,
          source: dto.source.trim(),
          summary: dto.summary?.trim() || undefined,
          status: LeadStatus.NEW,
        },
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
              city: true,
              state: true,
            },
          },
        },
      });

      await this.audit.log(
        tenantId,
        {
          actorUserId: userId,
          entity: 'Lead',
          entityId: lead.id,
          action: 'create',
          detail: { source: dto.source },
        },
        tx,
      );

      return lead;
    });
  }

  async list(tenantId: string, role: TenantRole, search?: string) {
    this.access.assertOffice(role);
    const where = withTenant(tenantId, search
      ? {
          OR: [
            { summary: { contains: search, mode: 'insensitive' as const } },
            { source: { contains: search, mode: 'insensitive' as const } },
            { customer: { firstName: { contains: search, mode: 'insensitive' as const } } },
            { customer: { lastName: { contains: search, mode: 'insensitive' as const } } },
            { customer: { phone: { contains: search } } },
          ],
        }
      : {});

    return this.prisma.lead.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
            city: true,
            state: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async convert(
    tenantId: string,
    role: TenantRole,
    userId: string,
    leadId: string,
    dto: ConvertLeadDto,
  ) {
    this.access.assertOffice(role);

    const lead = await this.prisma.lead.findFirst({
      where: withTenant(tenantId, { id: leadId }),
      include: { customer: true },
    });
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    const revenue = lead.customer;
    const firstName = dto.firstName ?? revenue?.firstName ?? 'Unknown';
    const lastName = dto.lastName ?? revenue?.lastName ?? 'Lead';
    const phone = dto.phone ?? revenue?.phone;
    if (!phone?.trim()) {
      throw new BadRequestException('Phone is required to create an HVAC customer');
    }

    return this.prisma.$transaction(async (tx) => {
      const hvacCustomer = await tx.hvacCustomer.create({
        data: {
          tenantId,
          firstName,
          lastName,
          phone: phone.trim(),
          email: dto.email ?? revenue?.email ?? undefined,
          billingAddress: revenue?.addressLine1
            ? [revenue.addressLine1, revenue.city, revenue.state, revenue.postalCode]
                .filter(Boolean)
                .join(', ')
            : undefined,
          notes: lead.summary ?? undefined,
        },
      });

      const address1 =
        dto.address1 ?? revenue?.addressLine1 ?? 'Address TBD — update before dispatch';
      const location = await tx.hvacLocation.create({
        data: {
          tenantId,
          customerId: hvacCustomer.id,
          address1,
          city: dto.city ?? revenue?.city ?? 'TBD',
          state: dto.state ?? revenue?.state ?? 'FL',
          postalCode: dto.postalCode ?? revenue?.postalCode ?? '00000',
        },
      });

      const jobNumber = await this.numbering.allocateJobNumber(tenantId, tx);
      const job = await tx.hvacJob.create({
        data: {
          tenantId,
          jobNumber,
          customerId: hvacCustomer.id,
          locationId: location.id,
          assignedUserId: dto.assignedUserId,
          scheduledStart: dto.scheduledStart
            ? new Date(dto.scheduledStart)
            : new Date(Date.now() + 24 * 60 * 60 * 1000),
          complaint: dto.complaint ?? lead.summary ?? 'Converted from lead',
          jobType: 'service',
          priority: 'NORMAL',
          status: 'SCHEDULED',
        },
      });

      await tx.lead.updateMany({
        where: withTenant(tenantId, { id: leadId }),
        data: { status: LeadStatus.WON, wonAt: new Date() },
      });

      await this.audit.log(
        tenantId,
        {
          actorUserId: userId,
          entity: 'Lead',
          entityId: leadId,
          action: 'convert_hvac',
          detail: { hvacCustomerId: hvacCustomer.id, hvacJobId: job.id },
        },
        tx,
      );

      return { leadId, hvacCustomer, location, job };
    });
  }
}