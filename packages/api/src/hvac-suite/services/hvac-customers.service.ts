import { Injectable } from '@nestjs/common';
import { Prisma, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { CreateHvacCustomerDto, UpdateHvacCustomerDto } from '../dto/customers.dto';
import { CreateHvacLocationDto, UpdateHvacLocationDto } from '../dto/locations.dto';

@Injectable()
export class HvacCustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
  ) {}

  async listCustomers(tenantId: string, search?: string) {
    const where: Prisma.HvacCustomerWhereInput = withTenant(tenantId, search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {});
    return this.prisma.hvacCustomer.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });
  }

  async getCustomer(tenantId: string, id: string) {
    return this.access.findEntityOr404(() =>
      this.prisma.hvacCustomer.findFirst({
        where: withTenant(tenantId, { id }),
        include: { locations: { include: { equipment: true } } },
      }),
    );
  }

  async createCustomer(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacCustomerDto,
  ) {
    this.access.assertOffice(role);
    const customer = await this.prisma.hvacCustomer.create({
      data: { tenantId, ...dto },
    });
    await this.audit.log(tenantId, {
      actorUserId: userId,
      entity: 'HvacCustomer',
      entityId: customer.id,
      action: 'create',
    });
    return customer;
  }

  async updateCustomer(
    tenantId: string,
    role: TenantRole,
    userId: string,
    id: string,
    dto: UpdateHvacCustomerDto,
  ) {
    this.access.assertOffice(role);
    await this.getCustomer(tenantId, id);
    const updated = await this.prisma.hvacCustomer.update({
      where: { id },
      data: dto,
    });
    await this.audit.log(tenantId, {
      actorUserId: userId,
      entity: 'HvacCustomer',
      entityId: id,
      action: 'update',
    });
    return updated;
  }

  async createLocation(
    tenantId: string,
    role: TenantRole,
    userId: string,
    customerId: string,
    dto: CreateHvacLocationDto,
  ) {
    this.access.assertOffice(role);
    await this.getCustomer(tenantId, customerId);
    const location = await this.prisma.hvacLocation.create({
      data: { tenantId, customerId, ...dto },
    });
    await this.audit.log(tenantId, {
      actorUserId: userId,
      entity: 'HvacLocation',
      entityId: location.id,
      action: 'create',
    });
    return location;
  }

  async updateLocation(
    tenantId: string,
    role: TenantRole,
    userId: string,
    locationId: string,
    dto: UpdateHvacLocationDto,
  ) {
    this.access.assertOffice(role);
    await this.access.findEntityOr404(() =>
      this.prisma.hvacLocation.findFirst({ where: withTenant(tenantId, { id: locationId }) }),
    );
    return this.prisma.hvacLocation.update({ where: { id: locationId }, data: dto });
  }
}