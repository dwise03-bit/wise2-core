import { BadRequestException, Injectable } from '@nestjs/common';
import { HvacReadingSource, TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { withTenant } from '../../common/prisma/tenant-isolation';
import {
  PT_DATA_VERSION,
  bubbleSaturationF,
  dewSaturationF,
  subcoolingF,
  superheatF,
} from '@wise2/hvac-refrigerant';
import { mapPrismaRefrigerant } from '../refrigerant-map';
import { HvacAccessService } from './hvac-access.service';
import { HvacAuditService } from './hvac-audit.service';
import { HvacDiagnosticsService } from './diagnostics.service';
import { HvacNumberingService } from './numbering.service';
import { HVAC_DEMO_TENANT_SLUG } from '../hvac-demo-constants';
import { CreateHvacReadingSetDto } from '../dto/readings.dto';
import { HvacIdempotencyService } from './hvac-idempotency.service';
import { refreshJobReadingComparison } from '../reading-comparison-job.util';

@Injectable()
export class HvacReadingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: HvacAccessService,
    private readonly audit: HvacAuditService,
    private readonly numbering: HvacNumberingService,
    private readonly diagnostics: HvacDiagnosticsService,
    private readonly idempotency: HvacIdempotencyService,
  ) {}

  async listForJob(tenantId: string, role: TenantRole, userId: string, jobId: string) {
    await this.access.assertJobAccess(tenantId, jobId, userId, role);
    return this.prisma.hvacReadingSet.findMany({
      where: withTenant(tenantId, { jobId }),
      include: { checks: true },
      orderBy: { capturedAt: 'desc' },
    });
  }

  private async assertDemoForSimulated(tenantId: string, source: HvacReadingSource) {
    if (source !== 'SIMULATED') return;
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { demoMode: true, slug: true },
    });
    if (
      !tenant?.demoMode ||
      tenant.slug !== HVAC_DEMO_TENANT_SLUG
    ) {
      throw new BadRequestException(
        'Simulated readings are only allowed for the seeded HVAC demo company.',
      );
    }
  }

  private enrichCalcs(
    refrigerantPrisma: string | null | undefined,
    dto: CreateHvacReadingSetDto,
  ) {
    const refrigerant = mapPrismaRefrigerant(refrigerantPrisma);
    let suctionDewF = dto.suctionDewF ?? null;
    let liquidBubbleF = dto.liquidBubbleF ?? null;
    let superheat = dto.superheatF ?? null;
    let subcool = dto.subcoolingF ?? null;
    let deltaT = dto.deltaTF ?? null;
    let tesp = dto.tespInWc ?? null;

    if (refrigerant) {
      if (dto.suctionPsig != null && suctionDewF === null) {
        suctionDewF = dewSaturationF(refrigerant, dto.suctionPsig).value;
      }
      if (dto.liquidPsig != null && liquidBubbleF === null) {
        liquidBubbleF = bubbleSaturationF(refrigerant, dto.liquidPsig).value;
      }
      if (dto.suctionPsig != null && dto.suctionLineTempF != null && superheat === null) {
        superheat = superheatF(refrigerant, dto.suctionPsig, dto.suctionLineTempF).value;
      }
      if (dto.liquidPsig != null && dto.liquidLineTempF != null && subcool === null) {
        subcool = subcoolingF(refrigerant, dto.liquidPsig, dto.liquidLineTempF).value;
      }
    }

    if (dto.returnDbF != null && dto.supplyDbF != null && deltaT === null) {
      deltaT = Number((dto.returnDbF - dto.supplyDbF).toFixed(1));
    }
    if (
      dto.returnStaticInWc != null &&
      dto.supplyStaticInWc != null &&
      tesp === null
    ) {
      tesp = Number((dto.returnStaticInWc + dto.supplyStaticInWc).toFixed(2));
    }

    return {
      suctionDewF,
      liquidBubbleF,
      superheatF: superheat,
      subcoolingF: subcool,
      deltaTF: deltaT,
      tespInWc: tesp,
      calcVersion: PT_DATA_VERSION,
    };
  }

  async create(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacReadingSetDto,
    idempotencyKey?: string,
  ) {
    return this.idempotency
      .replay(tenantId, userId, idempotencyKey, 'reading-create', async () => ({
        statusCode: 201,
        body: await this.createReading(tenantId, role, userId, dto),
      }))
      .then((r) => r.body);
  }

  private async createReading(
    tenantId: string,
    role: TenantRole,
    userId: string,
    dto: CreateHvacReadingSetDto,
  ) {
    this.access.assertWrite(role);
    await this.access.assertJobAccess(tenantId, dto.jobId, userId, role);
    await this.assertDemoForSimulated(tenantId, dto.source);

    const job = await this.access.getJobForTenant(tenantId, dto.jobId);
    const equipmentId = dto.equipmentId ?? job.equipmentId ?? undefined;
    const equipment = equipmentId
      ? await this.prisma.hvacEquipment.findFirst({
          where: withTenant(tenantId, { id: equipmentId }),
        })
      : null;

    if (
      dto.refrigerant &&
      equipment?.refrigerant &&
      dto.refrigerant !== equipment.refrigerant
    ) {
      throw new BadRequestException(
        'Reading refrigerant does not match equipment on this job. Recheck probe assignment and refrigerant type.',
      );
    }

    const calcs = this.enrichCalcs(dto.refrigerant ?? equipment?.refrigerant, dto);
    const settings = await this.numbering.ensureSettings(tenantId);

    return this.prisma.$transaction(async (tx) => {
      const reading = await tx.hvacReadingSet.create({
        data: {
          tenantId,
          jobId: dto.jobId,
          equipmentId: equipmentId ?? null,
          kind: dto.kind,
          mode: dto.mode,
          source: dto.source,
          capturedAt: new Date(dto.capturedAt),
          capturedByUserId: userId,
          refrigerant: dto.refrigerant ?? equipment?.refrigerant,
          suctionPsig: dto.suctionPsig,
          liquidPsig: dto.liquidPsig,
          suctionLineTempF: dto.suctionLineTempF,
          liquidLineTempF: dto.liquidLineTempF,
          dischargeTempF: dto.dischargeTempF,
          outdoorDbF: dto.outdoorDbF,
          indoorWbF: dto.indoorWbF,
          returnDbF: dto.returnDbF,
          supplyDbF: dto.supplyDbF,
          returnWbF: dto.returnWbF,
          supplyWbF: dto.supplyWbF,
          returnStaticInWc: dto.returnStaticInWc,
          supplyStaticInWc: dto.supplyStaticInWc,
          voltageL1: dto.voltageL1,
          voltageL2: dto.voltageL2,
          currentL1: dto.currentL1,
          currentL2: dto.currentL2,
          capacitanceMfd: dto.capacitanceMfd,
          ...calcs,
        },
      });

      const checks = this.diagnostics.buildChecks(reading, equipment, settings);
      if (checks.length) {
        await tx.hvacDiagnosticCheck.createMany({
          data: checks.map((c) => ({
            tenantId,
            readingSetId: reading.id,
            ...c,
          })),
        });
      }

      await this.audit.log(
        tenantId,
        {
          actorUserId: userId,
          entity: 'HvacReadingSet',
          entityId: reading.id,
          action: 'create',
          detail: { jobId: dto.jobId, kind: dto.kind },
        },
        tx,
      );

      return tx.hvacReadingSet.findUniqueOrThrow({
        where: { id: reading.id },
        include: { checks: true },
      });
    }).then(async (reading) => {
      await refreshJobReadingComparison(this.prisma, tenantId, dto.jobId);
      return reading;
    });
  }
}