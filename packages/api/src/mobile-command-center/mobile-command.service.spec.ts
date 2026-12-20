import { MobileApprovalStore } from './mobile-approval.store';
import { MobileCommandService } from './mobile-command.service';
import { APIManager } from '../config/api-manager';

function makeService() {
  const approvals = new MobileApprovalStore();
  const apiManager = {
    healthCheck: async () => ({ status: 'ok' }),
  } as unknown as APIManager;
  return new MobileCommandService(approvals, apiManager);
}

describe('MobileCommandService', () => {
  it('requires confirm token for gated discord.post intent', async () => {
    const service = makeService();

    const first = await service.runCommand(
      'user-1',
      'discord.post #ops ship it',
      'ios',
    );
    expect(first.requires_confirm).toBe(true);
    expect(first.confirm_token).toBeTruthy();

    const second = await service.runCommand(
      'user-1',
      'discord.post #ops ship it',
      'ios',
      first.confirm_token as string,
    );
    expect(second.status).toBe('completed');
  });

  it('tracks pending approvals in status', async () => {
    const service = makeService();
    await service.runCommand('user-2', 'deploy production', 'watch-ultra-3');
    const status = await service.getStatus('user-2');
    expect(status.pendingApprovals).toBeGreaterThanOrEqual(1);
  });
});