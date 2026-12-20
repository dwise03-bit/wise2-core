import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as jwt from 'jsonwebtoken';
import request from 'supertest';
import { AuthModule } from '../../auth/auth.module';
import { MobileController } from './mobile.controller';
import { MobileCommandService } from './mobile-command.service';
import { MobileDiscordService } from './mobile-discord.service';
import { MobileStatusService } from './mobile-status.service';
import { VoiceCommandService } from './voice-command.service';
import { VoiceAssistantClient } from './voice-assistant.client';
import { PrismaService } from '../../prisma/prisma.service';

describe('MobileController auth & discord 501', () => {
  let app: INestApplication;
  const jwtSecret = 'mobile-command-auth-test';

  const commandService = {
    submitCommand: jest.fn().mockResolvedValue({ status: 'completed', summary: 'ok' }),
    decideApproval: jest.fn(),
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = jwtSecret;
    delete process.env.WISE2_DISCORD_BRIDGE_URL;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule],
      controllers: [MobileController],
      providers: [
        { provide: MobileStatusService, useValue: { getStatus: jest.fn().mockResolvedValue({ generatedAt: 'now' }) } },
        { provide: MobileCommandService, useValue: commandService },
        MobileDiscordService,
        { provide: VoiceCommandService, useValue: { execute: jest.fn() } },
        { provide: VoiceAssistantClient, useValue: { transcribeBase64: jest.fn() } },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({ $connect: jest.fn(), $disconnect: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  function authHeader() {
    const token = jwt.sign(
      { sub: 'mobile-user', email: 'mobile@wise2.net', role: 'FOUNDER' },
      jwtSecret,
      { expiresIn: '1h' },
    );
    return `Bearer ${token}`;
  }

  it('returns 401 without JWT on status', async () => {
    await request(app.getHttpServer()).get('/api/v1/mobile/status').expect(401);
  });

  it('returns 501 when discord bridge is not configured', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/mobile/discord/channels')
      .set('Authorization', authHeader())
      .expect(501);
    expect(res.body.code).toBe('DISCORD_NOT_CONFIGURED');
    expect(res.body.guildId).toBeTruthy();
  });

  it('accepts mobile command with JWT', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/mobile/command')
      .set('Authorization', authHeader())
      .send({ command: 'status', source: 'razr' })
      .expect(200);
    expect(commandService.submitCommand).toHaveBeenCalled();
  });
});