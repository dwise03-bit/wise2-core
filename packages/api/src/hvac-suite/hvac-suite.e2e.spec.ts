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
  let techToken: string;
  let otherToken: string;
  let tenantId: string;
  let otherTenantId: string;
  let userId: string;
  let techUserId: string;
  let otherUserId: string;
  const stamp = Date.now();

  const tinyPng =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  beforeAll(async () => {
    process.env.HVAC_SUITE_UPLOAD_DIR =
      process.env.HVAC_SUITE_UPLOAD_DIR ?? `/tmp/hvac-suite-upload-e2e-${Date.now()}`;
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
    techUserId = `hvac-e2e-tech-${stamp}`;
    otherUserId = `hvac-e2e-other-${stamp}`;

    const tenant = await prisma.tenant.create({
      data: {
        slug: `hvac-suite-e2e-${stamp}`,
        name: 'HVAC E2E Tenant',
        demoMode: true,
        state: 'ACTIVE',
      },
    });
    tenantId = tenant.id;

    const otherTenant = await prisma.tenant.create({
      data: {
        slug: `hvac-suite-e2e-b-${stamp}`,
        name: 'HVAC E2E Tenant B',
        demoMode: true,
        state: 'ACTIVE',
      },
    });
    otherTenantId = otherTenant.id;

    await prisma.tenantMembership.createMany({
      data: [
        { tenantId, userId, role: 'OWNER' },
        { tenantId, userId: techUserId, role: 'TECHNICIAN' },
        { tenantId: otherTenantId, userId: otherUserId, role: 'OWNER' },
      ],
    });

    const secret = process.env.JWT_SECRET!;
    accessToken = jwt.sign({ sub: userId, email: `hvac-e2e-${stamp}@example.com` }, secret);
    techToken = jwt.sign({ sub: techUserId, email: `hvac-e2e-tech-${stamp}@example.com` }, secret);
    otherToken = jwt.sign(
      { sub: otherUserId, email: `hvac-e2e-b-${stamp}@example.com` },
      secret,
    );
  });

  afterAll(async () => {
    if (otherTenantId) {
      await prisma.tenant.delete({ where: { id: otherTenantId } }).catch(() => undefined);
    }
    if (tenantId) {
      await prisma.tenant.delete({ where: { id: tenantId } }).catch(() => undefined);
    }
    await app?.close();
  });

  it('rejects cross-tenant job access', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({ firstName: 'Cross', lastName: 'Tenant', phone: '555-0199' })
      .expect(201);

    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set(auth)
      .send({ address1: '1 Test Ln', city: 'Tampa', state: 'FL', postalCode: '33601' })
      .expect(201);

    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: techUserId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Isolation test',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobRes.body.id}`)
      .set({ Authorization: `Bearer ${otherToken}`, 'x-tenant-id': otherTenantId })
      .expect(404);
  });

  it('technician cannot read unassigned jobs', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const techAuth = { Authorization: `Bearer ${techToken}`, 'x-tenant-id': tenantId };

    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({ firstName: 'Tech', lastName: 'Gate', phone: '555-0188' })
      .expect(201);

    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set(auth)
      .send({ address1: '2 Gate St', city: 'Tampa', state: 'FL', postalCode: '33602' })
      .expect(201);

    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: userId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Assigned to owner not tech',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobRes.body.id}`)
      .set(techAuth)
      .expect(404);
  });

  it('runs lead convert, refrigerant calcs, quote options, link approval, invoice payments, report', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };

    const lead = await prisma.lead.create({
      data: {
        tenantId,
        source: 'e2e',
        status: 'NEW',
        summary: 'No cooling — E2E lead',
      },
    });

    const convertRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/leads/${lead.id}/convert`)
      .set(auth)
      .send({
        phone: '555-0101',
        firstName: 'Pat',
        lastName: 'Homeowner',
        complaint: 'No cooling',
        assignedUserId: techUserId,
        address1: '1420 Palm Cove Lane',
        city: 'Lakeland',
        state: 'FL',
        postalCode: '33803',
      })
      .expect(201);

    expect(convertRes.body.job.id).toBeDefined();
    const jobId = convertRes.body.job.id;

    const equipmentRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/locations/${convertRes.body.location.id}/equipment`)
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

    await request(app.getHttpServer())
      .patch(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .send({ equipmentId: equipmentRes.body.id })
      .expect(200);

    const r410Res = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'TEST_IN',
        mode: 'COOLING',
        source: 'MANUAL',
        capturedAt: new Date().toISOString(),
        suctionPsig: 118,
        liquidPsig: 350,
        suctionLineTempF: 52,
        liquidLineTempF: 95,
        returnDbF: 75,
        supplyDbF: 58,
      })
      .expect(201);

    expect(r410Res.body.suctionPsig).toBe(118);
    expect(r410Res.body.liquidPsig).toBe(350);
    expect(r410Res.body.subcoolingF).toBeCloseTo(11.7, 1);
    expect(r410Res.body.superheatF).toBeDefined();
    expect(r410Res.body.checks?.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'TEST_IN',
        mode: 'COOLING',
        source: 'SIMULATED',
        capturedAt: new Date().toISOString(),
        suctionPsig: 100,
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .send({ equipmentId: null })
      .expect(200);

    const noRefReading = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'OTHER',
        mode: 'COOLING',
        source: 'MANUAL',
        capturedAt: new Date().toISOString(),
        suctionPsig: 110,
        suctionLineTempF: 50,
        refrigerant: null,
      })
      .expect(201);

    expect(noRefReading.body.superheatF).toBeNull();
    expect(noRefReading.body.subcoolingF).toBeNull();

    await request(app.getHttpServer())
      .patch(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .send({ equipmentId: equipmentRes.body.id })
      .expect(200);

    const r32Equip = await request(app.getHttpServer())
      .post(`/api/hvac-suite/locations/${convertRes.body.location.id}/equipment`)
      .set(auth)
      .send({
        equipmentType: 'ac_condenser',
        manufacturer: 'Daikin',
        model: 'R32-test',
        serial: `SN32-${stamp}`,
        refrigerant: 'R_32',
        meteringDevice: 'txv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .send({ equipmentId: r32Equip.body.id })
      .expect(200);

    const r32Res = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'TEST_OUT',
        mode: 'COOLING',
        source: 'MANUAL',
        capturedAt: new Date().toISOString(),
        liquidPsig: 330,
        liquidLineTempF: 92,
        suctionPsig: 120,
        suctionLineTempF: 50,
      })
      .expect(201);

    expect(r32Res.body.subcoolingF).toBeCloseTo(8.9, 1);

    const outOfRange = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set(auth)
      .send({
        jobId,
        kind: 'TEST_IN',
        mode: 'COOLING',
        source: 'MANUAL',
        capturedAt: new Date().toISOString(),
        liquidPsig: 9999,
        liquidLineTempF: 95,
      })
      .expect(201);

    expect(outOfRange.body.subcoolingF).toBeNull();

    const quoteRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/quotes')
      .set(auth)
      .send({ jobId })
      .expect(201);

    const quoteId = quoteRes.body.id;

    const line = {
      description: 'Capacitor replacement',
      quantity: 1,
      unitPriceCents: 15000,
      taxable: true,
    };

    const opt1 = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/options`)
      .set(auth)
      .send({ position: 1, name: 'Good', lines: [line] })
      .expect(201);

    const opt2 = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/options`)
      .set(auth)
      .send({
        position: 2,
        name: 'Better',
        lines: [{ ...line, description: 'Capacitor + hard start', unitPriceCents: 22000 }],
      })
      .expect(201);

    const opt3 = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/options`)
      .set(auth)
      .send({
        position: 3,
        name: 'Best',
        lines: [{ ...line, description: 'Full compressor service', unitPriceCents: 45000 }],
      })
      .expect(201);

    const linkRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteId}/approval-links`)
      .set(auth)
      .send({ expiresAt: new Date(Date.now() + 86400000).toISOString() })
      .expect(201);

    const publicGet = await request(app.getHttpServer())
      .get(`/api/hvac-suite/public/approval/${linkRes.body.token}`)
      .expect(200);

    expect(publicGet.body.customerName).toBeDefined();
    expect(publicGet.body.customer).toBeUndefined();
    expect(publicGet.body.location).toBeUndefined();
    expect(publicGet.body.options.length).toBeGreaterThanOrEqual(3);

    await request(app.getHttpServer())
      .post(`/api/hvac-suite/public/approval/${linkRes.body.token}`)
      .send({
        optionId: opt2.body.id,
        decision: 'APPROVED',
        signerName: 'Pat Homeowner',
        signaturePng: `data:image/png;base64,${tinyPng}`,
      })
      .expect(201);

    const invoiceRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/invoices')
      .set(auth)
      .send({ jobId, quoteId, issuedAt: new Date().toISOString() })
      .expect(201);

    const invoiceId = invoiceRes.body.id;
    const total = invoiceRes.body.totalCents as number;

    await request(app.getHttpServer())
      .post(`/api/hvac-suite/invoices/${invoiceId}/send`)
      .set(auth)
      .send({})
      .expect(201);

    const partial = Math.floor(total / 2);
    await request(app.getHttpServer())
      .post(`/api/hvac-suite/invoices/${invoiceId}/payments`)
      .set(auth)
      .send({
        amountCents: partial,
        method: 'CHECK',
        receivedAt: new Date().toISOString(),
      })
      .expect(201);

    const midJob = await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .expect(200);
    expect(midJob.body.status).not.toBe('PAID');

    await request(app.getHttpServer())
      .post(`/api/hvac-suite/invoices/${invoiceId}/payments`)
      .set(auth)
      .send({
        amountCents: total - partial,
        method: 'CARD_EXTERNAL',
        receivedAt: new Date().toISOString(),
      })
      .expect(201);

    const finalized = await request(app.getHttpServer())
      .put(`/api/hvac-suite/jobs/${jobId}/report`)
      .set(auth)
      .send({
        customerSummary: 'E2E completed cooling repair.',
        recommendations: 'Annual maintenance.',
        finalize: true,
      })
      .expect(200);

    const share = await request(app.getHttpServer())
      .post(`/api/hvac-suite/jobs/${jobId}/report/share-link`)
      .set(auth)
      .send({ expiresAt: new Date(Date.now() + 86400000).toISOString() })
      .expect(201);

    const publicReport = await request(app.getHttpServer())
      .get(`/api/hvac-suite/public/report/${share.body.token}`)
      .expect(200);

    expect(publicReport.body.customerName).toBeDefined();
    expect(Array.isArray(publicReport.body.readings)).toBe(true);
    expect(finalized.body.status).toBe('FINAL');

    const jobAfter = await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobId}`)
      .set(auth)
      .expect(200);

    expect(jobAfter.body.status).toBe('PAID');

    void opt1;
    void opt3;
    void r32Equip;
  });

  it('exposes dashboard stats from tenant data', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const dash = await request(app.getHttpServer()).get('/api/hvac-suite/dashboard').set(auth).expect(200);
    expect(dash.body).toHaveProperty('leadsNew');
    expect(dash.body).toHaveProperty('jobsInProgress');
    expect(dash.body).toHaveProperty('openEstimatesUpToCents');
    expect(dash.body).toHaveProperty('computedAt');
  });

  it('rejects mutating locked quote options', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({ firstName: 'Lock', lastName: 'Test', phone: '555-0111' })
      .expect(201);
    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set(auth)
      .send({ address1: '1 Lock', city: 'Tampa', state: 'FL', postalCode: '33601' })
      .expect(201);
    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: techUserId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Lock test',
      })
      .expect(201);
    const quoteRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/quotes')
      .set(auth)
      .send({ jobId: jobRes.body.id })
      .expect(201);
    const opt = await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteRes.body.id}/options`)
      .set(auth)
      .send({
        position: 1,
        name: 'Only',
        lines: [{ description: 'x', quantity: 1, unitPriceCents: 1000, taxable: false }],
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteRes.body.id}/approve`)
      .set(auth)
      .send({
        optionId: opt.body.id,
        decision: 'APPROVED',
        signerName: 'Pat',
        signaturePng: `data:image/png;base64,${tinyPng}`,
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/hvac-suite/quotes/${quoteRes.body.id}/options`)
      .set(auth)
      .send({
        position: 2,
        name: 'Late',
        lines: [{ description: 'y', quantity: 1, unitPriceCents: 2000, taxable: false }],
      })
      .expect(400);
  });

  it('phase 2: technician cannot create price items', async () => {
    const techAuth = { Authorization: `Bearer ${techToken}`, 'x-tenant-id': tenantId };
    await request(app.getHttpServer())
      .post('/api/hvac-suite/price-items')
      .set(techAuth)
      .send({ name: 'Blocked', unitPriceCents: 1000 })
      .expect(403);
  });

  it('phase 2: CSV import validate reports row errors', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const res = await request(app.getHttpServer())
      .post('/api/hvac-suite/price-items/import/validate')
      .set(auth)
      .send({ csv: 'code,name,price\n,,not-a-number' })
      .expect(200);
    expect(res.body.errors?.length).toBeGreaterThan(0);
  });

  it('phase 2: quote template snapshots prices', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const item = await request(app.getHttpServer())
      .post('/api/hvac-suite/price-items')
      .set(auth)
      .send({ name: 'Capacitor', unitPriceCents: 12000, kind: 'PART' })
      .expect(201);
    const template = await request(app.getHttpServer())
      .post('/api/hvac-suite/quote-templates')
      .set(auth)
      .send({
        name: 'E2E tiers',
        options: [{ position: 1, name: 'Good', lines: [{ priceItemId: item.body.id, quantity: 1 }] }],
      })
      .expect(201);
    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({ firstName: 'Snap', lastName: 'Shot', phone: '555-0202' })
      .expect(201);
    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set(auth)
      .send({ address1: '2 Snap', city: 'Tampa', state: 'FL', postalCode: '33602' })
      .expect(201);
    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: techUserId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Snapshot',
      })
      .expect(201);
    const quoteRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/jobs/${jobRes.body.id}/quotes/from-template`)
      .set(auth)
      .send({ templateId: template.body.id })
      .expect(201);
    const lineTotal = quoteRes.body.options?.[0]?.lines?.[0]?.unitPriceCents;
    expect(lineTotal).toBe(12000);
    await request(app.getHttpServer())
      .patch(`/api/hvac-suite/price-items/${item.body.id}`)
      .set(auth)
      .send({ unitPriceCents: 15000 })
      .expect(200);
    const quoteAfter = await request(app.getHttpServer())
      .get(`/api/hvac-suite/quotes/${quoteRes.body.id}`)
      .set(auth)
      .expect(200);
    expect(quoteAfter.body.options?.[0]?.lines?.[0]?.unitPriceCents).toBe(12000);
  });

  it('phase 2: rejects bad uploads and cross-tenant attachment access', async () => {
    const auth = { Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId };
    const otherAuth = { Authorization: `Bearer ${otherToken}`, 'x-tenant-id': otherTenantId };
    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set(auth)
      .send({ firstName: 'Photo', lastName: 'Test', phone: '555-0303' })
      .expect(201);
    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set(auth)
      .send({ address1: '3 Cam', city: 'Tampa', state: 'FL', postalCode: '33603' })
      .expect(201);
    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set(auth)
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: techUserId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Upload',
      })
      .expect(201);
  const png = Buffer.from(tinyPng, 'base64');
    const techAuth = { Authorization: `Bearer ${techToken}`, 'x-tenant-id': tenantId };
    const upload = await request(app.getHttpServer())
      .post(`/api/hvac-suite/jobs/${jobRes.body.id}/attachments`)
      .set(techAuth)
      .field('tag', 'BEFORE')
      .attach('file', png, 'test.png')
      .expect(201);
    await request(app.getHttpServer())
      .get(`/api/hvac-suite/jobs/${jobRes.body.id}/attachments/${upload.body.id}/content`)
      .set(otherAuth)
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/hvac-suite/jobs/${jobRes.body.id}/attachments`)
      .set(auth)
      .field('tag', 'BEFORE')
      .attach('file', Buffer.from('not-an-image'), 'evil.exe')
      .expect(400);
  });

  it('phase 2: idempotent reading create replays same response', async () => {
    const techAuth = { Authorization: `Bearer ${techToken}`, 'x-tenant-id': tenantId };
    const customerRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/customers')
      .set({ Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId })
      .send({ firstName: 'Idem', lastName: 'Potent', phone: '555-0404' })
      .expect(201);
    const locRes = await request(app.getHttpServer())
      .post(`/api/hvac-suite/customers/${customerRes.body.id}/locations`)
      .set({ Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId })
      .send({ address1: '4 Id', city: 'Tampa', state: 'FL', postalCode: '33604' })
      .expect(201);
    const jobRes = await request(app.getHttpServer())
      .post('/api/hvac-suite/jobs')
      .set({ Authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId })
      .send({
        customerId: customerRes.body.id,
        locationId: locRes.body.id,
        assignedUserId: techUserId,
        scheduledStart: new Date().toISOString(),
        complaint: 'Idem',
      })
      .expect(201);
    const key = `idem-${stamp}`;
    const body = {
      jobId: jobRes.body.id,
      kind: 'TEST_IN',
      mode: 'COOLING',
      source: 'MANUAL',
      capturedAt: new Date().toISOString(),
      returnDbF: 75,
      supplyDbF: 55,
    };
    const first = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set({ ...techAuth, 'x-idempotency-key': key })
      .send(body)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/hvac-suite/readings')
      .set({ ...techAuth, 'x-idempotency-key': key })
      .send(body)
      .expect(201);
    expect(second.body.id).toBe(first.body.id);
  });
});