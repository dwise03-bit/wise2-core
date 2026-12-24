import { VoiceCommandMapService } from './voice-command-map.service';
import { assessVoiceIntentRisk } from './approval-risk';

describe('VoiceCommandMapService', () => {
  let service: VoiceCommandMapService;

  beforeEach(() => {
    service = new VoiceCommandMapService();
    service.onModuleInit();
  });

  it('loads 15 command phrases including discord intents', () => {
    const map = service.getMap();
    expect(map.commands).toHaveLength(15);
    expect(map.wake_phrase).toBeTruthy();
    expect(service.getByIntent('discord.post')?.approval).toBe('gated');
    expect(service.getByIntent('discord.status')?.approval).toBe('none');
  });

  it('matches status check phrase', () => {
    const match = service.matchTranscript('Status check on agents');
    expect(match?.intent).toBe('mission.status');
  });

  it('maps gated pipeline to level 1+ risk', () => {
    const entry = service.getByIntent('pipeline.advance');
    expect(entry).toBeDefined();
    const risk = assessVoiceIntentRisk({
      intent: entry!.intent,
      approval: entry!.approval,
      actionDescription: entry!.action,
      transcript: 'Full push',
      requireConfirmFor: service.getMap().security.require_confirm_for,
    });
    expect(risk.requiresConfirm).toBe(true);
    expect(risk.level).toBeGreaterThanOrEqual(1);
  });
});