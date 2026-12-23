import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as jwt from 'jsonwebtoken';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma/prisma.service';
import { HvacTroubleshooterController } from './hvac-troubleshooter.controller';
import { HvacTroubleshooterService } from './hvac-troubleshooter.service';

describe('HvacTroubleshooterController auth', () => {
  let app: INestApplication;
  const jwtSecret = 'hvac-troubleshooter-auth-test-secret';

  beforeAll(async () => {
    process.env.JWT_SECRET = jwtSecret;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule],
      controllers: [HvacTroubleshooterController],
      providers: [HvacTroubleshooterService],
    })
      .overrideProvider(PrismaService)
      .useValue({ $connect: jest.fn(), $disconnect: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /api/field-tech/hvac/device/register requires JWT', async () => {
    await request(app.getHttpServer())
      .post('/api/field-tech/hvac/device/register')
      .send({ deviceId: 'dev-1', name: 'Test Node' })
      .expect(401);
  });

  it('allows authenticated device registration', async () => {
    const token = jwt.sign(
      { sub: 'tech-1', email: 'tech@wise2.test', role: 'TECHNICIAN' },
      jwtSecret,
      { expiresIn: '1h' },
    );

    await request(app.getHttpServer())
      .post('/api/field-tech/hvac/device/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ deviceId: 'dev-1', name: 'Test Node' })
      .expect(201);
  });
});