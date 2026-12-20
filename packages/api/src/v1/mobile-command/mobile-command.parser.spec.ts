import { parseMobileCommand } from './mobile-command.parser';

describe('parseMobileCommand', () => {
  it('parses status with default target', () => {
    const parsed = parseMobileCommand('status');
    expect(parsed?.actionProfile).toBe('status');
    expect(parsed?.target).toBe('wise2');
  });

  it('parses restart with service arg', () => {
    const parsed = parseMobileCommand('restart wise2 wise2-api');
    expect(parsed).toEqual({
      actionProfile: 'restart',
      target: 'wise2',
      args: { service: 'wise2-api' },
      raw: 'restart wise2 wise2-api',
    });
  });

  it('rejects unknown commands', () => {
    expect(parseMobileCommand('rm -rf /')).toBeNull();
  });
});