import { Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { HvacAccessService } from './hvac-access.service';
import { HvacNumberingService } from './numbering.service';
import { UpdateHvacSettingsDto } from '../dto/settings.dto';

@Injectable()
export class HvacSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly numbering: HvacNumberingService,
  ) {}

  async get(tenantId: string) {
    return this.numbering.ensureSettings(tenantId);
  }

  async update(tenantId: string, role: TenantRole, dto: UpdateHvacSettingsDto) {
    this.access.assertAdmin(role);
    await this.numbering.ensureSettings(tenantId);
    return this.prisma.hvacCompanySettings.update({
      where: { tenantId },
      data: { ...dto },
    });
  }
}