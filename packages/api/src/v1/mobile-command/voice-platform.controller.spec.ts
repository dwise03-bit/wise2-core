import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as jwt from 'jsonwebtoken';
import request from 'supertest';
import { AuthModule } from '../../auth/auth.module';
import { VoicePlatformController } from './voice-platform.controller';
import { VoiceCommandService } from './voice-command.service';
import { KokoroTtsClient } from './kokoro-tts.client';
import { TtsPlaybackStore } from './tts-playback.store';
import { PrismaService } from '../../prisma/prisma.service';

describe('VoicePlatformController', () => {
  let app: INestApplication;
  const jwtSecret = 'voice-platform-test';

  beforeAll(async () => {
    process.env.JWT_SECRET = jwtSecret;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule],
      controllers: [VoicePlatformController],
      providers: [
        {
          provide: VoiceCommandService,
          useValue: {
            execute: jest.fn().mockResolvedValue({
              ok: true,
              matched_intent: 'mission.status',
              approval: 'none',
              requires_confirm: false,
              confirm_token: null,
              reply_text: 'Status ok',
              tts_url: null,
            }),
          },
        },
        {
          provide: KokoroTtsClient,
          useValue: {
            synthesize: jest.fn().mockResolvedValue({ ok: true, data: Buffer.from('RIFF'), contentType: 'audio/wav' }),
            listVoices: jest.fn().mockResolvedValue({ ok: true, data: { voices: ['am_michael'] } }),
          },
        },
        TtsPlaybackStore,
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
    return `Bearer ${jwt.sign({ sub: 'v1', email: 'v@wise2.net', role: 'FOUNDER' }, jwtSecret)}`;
  }

  it('requires auth for POST /api/v1/voice/command', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/voice/command')
      .send({ transcript: 'Status check', source: 'watch-ultra-3' })
      .expect(401);
  });

  it('returns voice command contract fields', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/voice/command')
      .set('Authorization', authHeader())
      .send({ transcript: 'Status check', source: 'ios', speak: false })
      .expect(200);
    expect(res.body).toMatchObject({
      ok: true,
      matched_intent: 'mission.status',
      approval: 'none',
      requires_confirm: false,
      reply_text: expect.any(String),
    });
  });
});