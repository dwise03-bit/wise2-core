import { VoiceCommandService } from './voice-command.service';
import { VoiceCommandMapService } from './voice-command-map.service';
import { ConfirmTokenStore } from './confirm-token.store';
import { MobileDiscordService } from './mobile-discord.service';
import { KokoroTtsClient } from './kokoro-tts.client';
import { TtsPlaybackStore } from './tts-playback.store';

describe('VoiceCommandService', () => {
  let service: VoiceCommandService;

  beforeEach(() => {
    const map = new VoiceCommandMapService();
    map.onModuleInit();
    service = new VoiceCommandService(
      map,
      new ConfirmTokenStore(),
      new MobileDiscordService(),
      { synthesize: jest.fn() } as unknown as KokoroTtsClient,
      new TtsPlaybackStore(),
    );
  });

  it('returns confirm_token for gated ingest without confirm_token', async () => {
    const res = await service.execute('user-1', {
      transcript: 'Route that to Sound Lab',
      source: 'watch-ultra-3',
      speak: false,
      voice: 'am_michael',
      speed: 1,
      confirm_token: null,
    });
    expect(res.matched_intent).toBe('soundlab.ingest');
    expect(res.approval).toBe('gated');
    expect(res.requires_confirm).toBe(true);
    expect(res.confirm_token).toMatch(/^ct_/);
  });

  it('handles discord.status without bridge', async () => {
    const res = await service.execute('user-1', {
      transcript: 'Discord status',
      source: 'ios',
      speak: false,
      voice: 'am_michael',
      speed: 1,
      confirm_token: null,
    });
    expect(res.ok).toBe(true);
    expect(res.matched_intent).toBe('discord.status');
    expect(res.requires_confirm).toBe(false);
  });
});