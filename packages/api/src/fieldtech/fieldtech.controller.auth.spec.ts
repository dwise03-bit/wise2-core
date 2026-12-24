import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as jwt from 'jsonwebtoken';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma/prisma.service';
import { FieldtechController, FieldtechPublicController } from './fieldtech.controller';
import { FieldtechService } from './fieldtech.service';

describe('FieldtechController record access', () => {
  let app: INestApplication;
  const jwtSecret = 'fieldtech-auth-test-secret';

  const ownerId = 'tech-owner';
  const otherId = 'tech-other';
  const jobId = 'job-owned';
  const otherJobId = 'job-other';
  const equipmentId = 'equip-1';

  const jobs = [
    {
      id: jobId,
      technicianId: ownerId,
      customerName: 'Owner Customer',
      customerPhone: '1',
      address: '1 Main',
      appointmentAt: new Date(),
      complaint: 'no cool',
      equipmentId,
      status: 'SCHEDULED',
      priority: 'NORMAL',
      notes: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: otherJobId,
      technicianId: otherId,
      customerName: 'Other Customer',
      customerPhone: '2',
      address: '2 Main',
      appointmentAt: new Date(),
      complaint: 'noise',
      equipmentId: 'equip-other',
      status: 'SCHEDULED',
      priority: 'NORMAL',
      notes: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const equipment = {
    id: equipmentId,
    customerName: 'Owner Customer',
    manufacturer: 'Carrier',
    equipmentType: 'RTU',
    model: 'M1',
    serial: 'S1',
    refrigerant: 'R-410A',
    voltage: '208',
    phase: '3',
    tonnage: 5,
    installationDate: null,
    location: 'Roof',
    filterSize: null,
    technicianNotes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const prismaMock = {
    fieldTechJob: {
      findMany: jest.fn(async ({ where }: { where: { technicianId?: string } }) =>
        jobs.filter((j) => !where.technicianId || j.technicianId === where.technicianId),
      ),
      findFirst: jest.fn(async ({ where }: { where: Record<string, unknown> }) => {
        if (where.id && where.technicianId) {
          return jobs.find((j) => j.id === where.id && j.technicianId === where.technicianId) ?? null;
        }
        if (where.technicianId && where.equipmentId) {
          return (
            jobs.find(
              (j) => j.technicianId === where.technicianId && j.equipmentId === where.equipmentId,
            ) ?? null
          );
        }
        if (where.equipmentId && where.technicianId && (where.technicianId as { not: string }).not) {
          const notId = (where.technicianId as { not: string }).not;
          return jobs.find((j) => j.equipmentId === where.equipmentId && j.technicianId !== notId) ?? null;
        }
        return null;
      }),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    fieldTechEquipment: {
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) =>
        where.id === equipmentId ? equipment : null,
      ),
      create: jest.fn(),
    },
    fieldTechServiceHistory: {
      findMany: jest.fn(async () => []),
    },
    fieldTechReading: {
      findMany: jest.fn(async () => []),
      create: jest.fn(),
    },
    fieldTechReport: {
      findUnique: jest.fn(async () => null),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    fieldTechRelease: {
      findFirst: jest.fn(async () => ({
        versionCode: 1,
        versionName: '1.0.0',
        apkUrl: 'https://example.test/app.apk',
        sha256: 'abc',
        required: false,
        releaseNotes: 'test',
      })),
    },
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = jwtSecret;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule],
      controllers: [FieldtechController, FieldtechPublicController],
      providers: [FieldtechService],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  function bearer(userId: string) {
    const token = jwt.sign(
      { sub: userId, email: `${userId}@wise2.test`, role: 'TECHNICIAN' },
      jwtSecret,
      { expiresIn: '1h' },
    );
    return `Bearer ${token}`;
  }

  it('returns 401 without JWT for protected fieldtech routes', async () => {
    await request(app.getHttpServer()).get('/api/fieldtech/jobs').expect(401);
  });

  it('allows the assigned technician to read their job', async () => {
    await request(app.getHttpServer())
      .get(`/api/fieldtech/jobs/${jobId}`)
      .set('Authorization', bearer(ownerId))
      .expect(200);
  });

  it('returns 404 when another technician requests the job', async () => {
    await request(app.getHttpServer())
      .get(`/api/fieldtech/jobs/${jobId}`)
      .set('Authorization', bearer(otherId))
      .expect(404);
  });

  it('returns 404 for equipment not linked to the technician job', async () => {
    await request(app.getHttpServer())
      .get(`/api/fieldtech/equipment/${equipmentId}`)
      .set('Authorization', bearer(otherId))
      .expect(404);
  });

  it('keeps releases endpoint public', async () => {
    await request(app.getHttpServer()).get('/api/fieldtech/public/releases/latest').expect(200);
  });
});