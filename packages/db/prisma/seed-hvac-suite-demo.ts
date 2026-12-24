/**
 * DEMO seed for WISE² HVAC suite — fictional data only.
 * Refused in production (NODE_ENV=production).
 *
 * Usage (from repo root):
 *   pnpm --filter @wise2/db exec ts-node -O '{"module":"commonjs"}' prisma/seed-hvac-suite-demo.ts
 *
 * Requires HVAC_SUITE_DEMO_SEED=true and a non-production DATABASE_URL.
 */
import { PrismaClient, HvacEquipmentType, HvacRefrigerantType, HvacMeteringDevice, HvacJobStatus, HvacJobType } from '@prisma/client';
import {
  HVAC_DEMO_OWNER_USER_ID,
  HVAC_DEMO_TECH_USER_ID,
} from './hvac-demo-constants';

const prisma = new PrismaClient();

const DEMO_PASSWORD_PLACEHOLDER =
  '$2b$10$7EqJtq98hPqEX7fNZFkyVeGpBNz7Z.L0JQYqJXqJXqJXqJXqJXqJXu';

async function ensureDemoUsers() {
  await prisma.user.upsert({
    where: { id: HVAC_DEMO_OWNER_USER_ID },
    create: {
      id: HVAC_DEMO_OWNER_USER_ID,
      email: 'demo-owner@example.invalid',
      name: 'DEMO Owner',
      passwordHash: DEMO_PASSWORD_PLACEHOLDER,
    },
    update: { name: 'DEMO Owner' },
  });
  await prisma.user.upsert({
    where: { id: HVAC_DEMO_TECH_USER_ID },
    create: {
      id: HVAC_DEMO_TECH_USER_ID,
      email: 'demo-tech@example.invalid',
      name: 'DEMO Technician',
      passwordHash: DEMO_PASSWORD_PLACEHOLDER,
    },
    update: { name: 'DEMO Technician' },
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('HVAC suite DEMO seed is refused in production.');
  }
  const uiE2e = process.env.HVAC_SUITE_UI_E2E === 'true';
  if (!uiE2e && process.env.HVAC_SUITE_DEMO_SEED !== 'true') {
    throw new Error(
      'Set HVAC_SUITE_DEMO_SEED=true to run this seed (off by default). This creates a DEMO-labeled tenant and sample no-cool job.',
    );
  }

  const slug = 'demo-fictional-hvac-suite';
  const tenant = await prisma.tenant.upsert({
    where: { slug },
    create: {
      slug,
      name: 'DEMO — Fictional Arctic Breeze HVAC (SIMULATED)',
      vertical: 'hvac',
      demoMode: true,
      revenueOsEnabled: false,
      state: 'ACTIVE',
    },
    update: {
      name: 'DEMO — Fictional Arctic Breeze HVAC (SIMULATED)',
      demoMode: true,
    },
  });

  await ensureDemoUsers();

  await prisma.hvacCompanySettings.upsert({
    where: { tenantId: tenant.id },
    create: {
      tenantId: tenant.id,
      displayName: 'Arctic Breeze HVAC (DEMO)',
      address: '100 Demo Lane, Fictional City, FS 00000',
      phone: '(555) 010-9999',
      invoicePrefix: 'DEMO-INV',
      taxRateBps: 700,
      paymentTermsText: 'DEMO — payment terms for testing only.',
      timeZone: 'America/New_York',
    },
    update: {
      timeZone: 'America/New_York',
    },
  });

  if (process.env.HVAC_SUITE_UI_E2E === 'true') {
    await prisma.hvacJob.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: HVAC_DEMO_OWNER_USER_ID } },
      create: { tenantId: tenant.id, userId: HVAC_DEMO_OWNER_USER_ID, role: 'OWNER' },
      update: { role: 'OWNER' },
    });
    await prisma.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: HVAC_DEMO_TECH_USER_ID } },
      create: { tenantId: tenant.id, userId: HVAC_DEMO_TECH_USER_ID, role: 'TECHNICIAN' },
      update: { role: 'TECHNICIAN' },
    });
    const sampleCustomer = await prisma.hvacCustomer.create({
      data: {
        tenantId: tenant.id,
        firstName: 'Alex',
        lastName: 'Sampleton',
        phone: '(555) 010-1001',
        email: 'alex.sampleton@example.invalid',
        tags: ['DEMO', 'SIMULATED'],
      },
    });
    const sampleLocation = await prisma.hvacLocation.create({
      data: {
        tenantId: tenant.id,
        customerId: sampleCustomer.id,
        address1: '42 Fictional Maple St',
        city: 'North Demo',
        state: 'FS',
        postalCode: '00042',
      },
    });
    const sampleEquipment = await prisma.hvacEquipment.create({
      data: {
        tenantId: tenant.id,
        locationId: sampleLocation.id,
        equipmentType: HvacEquipmentType.ac_condenser,
        manufacturer: 'DemoCool',
        model: 'DC-3T-DEMO',
        serial: 'DEMO-E2E-SAMPLE-001',
        refrigerant: HvacRefrigerantType.R_410A,
        meteringDevice: HvacMeteringDevice.txv,
        nominalTons: 3,
        oemTargetSubcoolF: 10,
        oemTargetSuperheatF: 10,
      },
    });
    const day = new Date();
    day.setDate(day.getDate() + 1);
    day.setHours(10, 0, 0, 0);
    await prisma.$transaction(async (tx) => {
      const settingsRow = await tx.hvacCompanySettings.update({
        where: { tenantId: tenant.id },
        data: { nextJobNumber: { increment: 1 } },
      });
      await tx.hvacJob.create({
        data: {
          tenantId: tenant.id,
          jobNumber: settingsRow.nextJobNumber - 1,
          customerId: sampleCustomer.id,
          locationId: sampleLocation.id,
          equipmentId: sampleEquipment.id,
          scheduledStart: day,
          complaint: 'DEMO — No cooling; warm air from vents (SIMULATED complaint).',
          status: HvacJobStatus.DISPATCHED,
          assignedUserId: HVAC_DEMO_TECH_USER_ID,
        },
      });
    });
    console.log(
      JSON.stringify(
        {
          label: 'DEMO_UI_E2E',
          tenantId: tenant.id,
          tenantSlug: slug,
          demoOwnerUserId: HVAC_DEMO_OWNER_USER_ID,
          demoTechUserId: HVAC_DEMO_TECH_USER_ID,
        },
        null,
        2,
      ),
    );
    return;
  }

  const customer = await prisma.hvacCustomer.create({
    data: {
      tenantId: tenant.id,
      firstName: 'Alex',
      lastName: 'Sampleton',
      companyName: 'Sampleton Residence (FICTIONAL)',
      phone: '(555) 010-1001',
      email: 'alex.sampleton@example.invalid',
      tags: ['DEMO', 'SIMULATED'],
      notes: 'DEMO customer — not a real person.',
    },
  });

  const location = await prisma.hvacLocation.create({
    data: {
      tenantId: tenant.id,
      customerId: customer.id,
      address1: '42 Fictional Maple St',
      city: 'North Demo',
      state: 'FS',
      postalCode: '00042',
      accessNotes: 'DEMO — gate code 0000',
    },
  });

  const equipment = await prisma.hvacEquipment.create({
    data: {
      tenantId: tenant.id,
      locationId: location.id,
      equipmentType: HvacEquipmentType.ac_condenser,
      manufacturer: 'DemoCool',
      model: 'DC-3T-DEMO',
      serial: 'DEMO-SN-0001',
      refrigerant: HvacRefrigerantType.R_410A,
      meteringDevice: HvacMeteringDevice.txv,
      nominalTons: 3,
      voltage: '240',
      phase: '1',
      oemTargetSubcoolF: 10,
      oemTargetSuperheatF: 10,
      notes: 'DEMO equipment record.',
    },
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const settings = await prisma.hvacCompanySettings.findUniqueOrThrow({
    where: { tenantId: tenant.id },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: HVAC_DEMO_OWNER_USER_ID } },
    create: {
      tenantId: tenant.id,
      userId: HVAC_DEMO_OWNER_USER_ID,
      role: 'OWNER',
    },
    update: { role: 'OWNER' },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: HVAC_DEMO_TECH_USER_ID } },
    create: {
      tenantId: tenant.id,
      userId: HVAC_DEMO_TECH_USER_ID,
      role: 'TECHNICIAN',
    },
    update: { role: 'TECHNICIAN' },
  });

  const job = await prisma.$transaction(async (tx) => {
    const updated = await tx.hvacCompanySettings.update({
      where: { tenantId: tenant.id },
      data: { nextJobNumber: { increment: 1 } },
    });
    const jobNumber = updated.nextJobNumber - 1;
    return tx.hvacJob.create({
      data: {
        tenantId: tenant.id,
        jobNumber,
        customerId: customer.id,
        locationId: location.id,
        equipmentId: equipment.id,
        scheduledStart: tomorrow,
        jobType: HvacJobType.service,
        complaint: 'DEMO — No cooling; warm air from vents (SIMULATED complaint).',
        status: HvacJobStatus.DISPATCHED,
        assignedUserId: HVAC_DEMO_TECH_USER_ID,
        officeNotes: 'DEMO seed job — assigned to demo technician for field testing.',
      },
    });
  });

  console.log(
    JSON.stringify(
      {
        label: 'DEMO',
        tenantId: tenant.id,
        tenantSlug: slug,
        customerId: customer.id,
        locationId: location.id,
        equipmentId: equipment.id,
        jobId: job.id,
        jobNumber: job.jobNumber,
        demoOwnerUserId: HVAC_DEMO_OWNER_USER_ID,
        demoTechUserId: HVAC_DEMO_TECH_USER_ID,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());