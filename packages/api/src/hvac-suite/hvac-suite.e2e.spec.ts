import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import * as jwt from 'jsonwebtoken';

const databaseUrl = process.env.DATABASE_URL;
const describeDb = databaseUrl ? describe : describe.skip;

describeDb('HVAC Suite E2E (phase 1 job flow)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let tenantId: string;
  let userId: string;
  const stamp = Date.now();

  const tinyPng =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();

    prisma = app.get(PrismaService);
    userId = `hvac-e2e-user-${stamp}`;

    const tenant = await prisma.tenant.create({
      data: {
        slug: `hvac-suite-e2e-${stamp}`,
        name: 'HVAC E2E Tenant',
        demoMode: true,
        state: 'ACTIVE',
      },
    });
    tenantId = tenant.id;

    await prisma.tenantMembership.create({
      data: { tenantId, userId, role: 'OWNER' },
    });

    const secret = process.env.JWT_SECRET!;
    accessToken = jwt.sign({ sub: userId, email: `hvac-e2e-${stamp}@example.com` }, secret);
  });

  afterAll(async () => {
    if (tenantId) {
      await prisma.tenant.delete({ where: { id: tenantId } }).catch(() => undefined);
    }
    await app?.close();
  });

  it('runs customer → job → reading → quote → approve → invoice → pay', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };

    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({
        firstName: 'Pat',
        lastName: 'Homeowner',
        phone: '555-0100',
        email: `pat-${stamp}@example.com`,
      })
      .expect(201);

    const customerId = customerRes.body.id;

    const locationRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerId}/locations`)
      .set(auth)
      .send({
        address1: '100 Cool St',
        city: 'Tampa',
        state: 'FL',
        postalCode: '33601',
      })
      .expect(201);

    const equipmentRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/locations/${locationRes.body.id}/equipment`)
      .set(auth)
      .send({
        equipmentType: 'ac_condenser',
        manufacturer: 'Carrier',
        model: '24ACC6',
        serial: `SN-${stamp}`,
        refrigerant: 'R_410A',
        meteringDevice: 'txv',
        oemTargetSubcoolF: 10,
        oemTargetSuperheatF: 10,
      })
      .expect(201);

    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId,
        locationId: locationRes.body.id,
        equipmentId: equipmentRes.body.id,
        assignedUserId: userId,
        scheduledStart: new Date().toISOString(),
        complaint: 'No cooling',
      })
      .expect(201);

    const jobId = jobRes.body.id;

    const readingRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'TEST_IN',
        mode: 'COOLING',
        source: 'MANUAL',
        capturedAt: new Date().toISOString(),
        suctionPsig: 118,
        liquidPsig: 300,
        suctionLineTempF: 52,
        liquidLineTempF: 90,
        returnDbF: 75,
        supplyDbF: 58,
      })
      .expect(201);

    expect(readingRes.body.superheatF).toBeDefined();
    expect(readingRes.body.checks?.length).toBeGreaterThan(0);

    const quoteRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/quotes')
      .set(auth)
      .send({ jobId })
      .expect(201);

    const quoteId = quoteRes.body.id;

    const optionRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/options`)
      .set(auth)
      .send({
        position: 1,
        name: 'Repair',
        lines: [
          {
            description: 'Capacitor replacement',
            quantity: 1,
            unitPriceCents: 15000,
            taxable: true,
          },
        ],
      })
      .expect(201);

    const optionId = optionRes.body.id;

    await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/approve`)
      .set(auth)
      .send({
        optionId,
        decision: 'APPROVED',
        signerName: 'Pat Homeowner',
        signaturePng: tinyPng,
      })
      .expect(201);

    const invoiceRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/invoices')
      .set(auth)
      .send({ jobId, quoteId, issuedAt: new Date().toISOString() })
      .expect(201);

    const invoiceId = invoiceRes.body.id;
    expect(invoiceRes.body.totalCents).toBeGreaterThan(15000);

    await request(app.getHttpServer())
      .post(`/api/hvac-suite/invoices/${invoiceId}/payments`)
      .set(auth)
      .send({
        amountCents: invoiceRes.body.totalCents,
        method: 'CARD_EXTERNAL',
        receivedAt: new Date().toISOString(),
      })
      .expect(201);

    const jobAfter = await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .expect(200);

    expect(jobAfter.body.status).toBe('PAID');
  });
});