import { Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import { HvacAccessService } from './hvac-access.service';
import { CreateHvacEquipmentDto, UpdateHvacEquipmentDto } from '../dto/equipment.dto';

@Injectable()
export class HvacEquipmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
  ) {}

  async create(
    tenantId: string,
    role: TenantRole,
    locationId: string,
    dto: CreateHvacEquipmentDto,
  ) {
    this.access.assertOffice(role);
    await this.access.findEntityOr404(() =>
      this.prisma.hvacLocation.findFirst({ where: withTenant(tenantId, { id: locationId }) }),
    );
    return this.prisma.hvacEquipment.create({
      data: {
        tenantId,
        locationId,
        ...dto,
        installDate: dto.installDate ? new Date(dto.installDate) : null,
        warrantyEnd: dto.warrantyEnd ? new Date(dto.warrantyEnd) : null,
      },
    });
  }

  async update(tenantId: string, role: TenantRole, id: string, dto: UpdateHvacEquipmentDto) {
    this.access.assertOffice(role);
    await this.access.findEntityOr404(() =>
      this.prisma.hvacEquipment.findFirst({ where: withTenant(tenantId, { id }) }),
    );
    return this.prisma.hvacEquipment.update({
      where: { id },
      data: {
        ...dto,
        installDate: dto.installDate ? new Date(dto.installDate) : undefined,
        warrantyEnd: dto.warrantyEnd ? new Date(dto.warrantyEnd) : undefined,
      },
    });
  }
}