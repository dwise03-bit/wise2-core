import { MobileCommandService } from './mobile-command.service';
import { MobileApprovalStore } from './mobile-approval.store';
import { VoiceCommandService } from './voice-command.service';

describe('MobileCommandService', () => {
  const relaySigning = {
    submitSignedJob: jest.fn(),
    parseSigningKey: jest.fn(),
  };

  const voiceCommands = {
    execute: jest.fn(),
    submitBusinessOsText: jest.fn(),
  } as unknown as VoiceCommandService;

  const approvals = new MobileApprovalStore();
  let service: MobileCommandService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new MobileCommandService(relaySigning as any, approvals, voiceCommands);
  });

  it('queues approval for restart without confirm', async () => {
    const result = await service.submitCommand({
      user: { id: 'u1', role: 'FOUNDER' },
      command: 'restart wise2 wise2-api',
      source: 'watch-ultra-3',
      confirm: false,
    });
    expect(result.requiresApproval).toBe(true);
    expect(result.approvalId).toMatch(/^ap_/);
    expect(result.status).toBe('pending_approval');
  });

  it('submits signed job when confirm is true', async () => {
  (relaySigning.submitSignedJob as jest.Mock).mockResolvedValue({
      ok: true,
      jobId: 'OPS-TEST-ABCD',
    });

    const pending = await service.submitCommand({
      user: { id: 'u1', role: 'FOUNDER', email: 'founder@wise2.net' },
      command: 'restart wise2 wise2-api',
      source: 'razr',
      confirm: false,
    });
    const decided = await service.decideApproval({
      approvalId: pending.approvalId!,
      userId: 'u1',
      decision: 'approve',
      user: { id: 'u1', role: 'FOUNDER', email: 'founder@wise2.net' },
    });
    expect(decided.jobId).toBe('OPS-TEST-ABCD');
    expect(relaySigning.submitSignedJob).toHaveBeenCalled();
  });
});