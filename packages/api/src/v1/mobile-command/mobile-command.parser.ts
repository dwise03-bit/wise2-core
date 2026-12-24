export interface ParsedMobileCommand {
  actionProfile: string;
  target: string;
  args: Record<string, string>;
  raw: string;
}

const DEFAULT_TARGET = () => process.env.MOBILE_DEFAULT_CONTROL_TARGET ?? 'wise2';

/**
 * Allowlisted text commands mirroring Discord /ops profiles. No free-form execution.
 */
export function parseMobileCommand(command: string): ParsedMobileCommand | null {
  const raw = command.trim();
  if (!raw) return null;
  const parts = raw.split(/\s+/);
  const head = parts[0].toLowerCase();

  switch (head) {
    case 'status':
      return { actionProfile: 'status', target: parts[1] ?? DEFAULT_TARGET(), args: {}, raw };
    case 'services':
      return { actionProfile: 'services', target: parts[1] ?? DEFAULT_TARGET(), args: {}, raw };
    case 'logs':
      return {
        actionProfile: 'logs',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ service: parts[2], lines: parts[3] }),
        raw,
      };
    case 'diagnose':
      return {
        actionProfile: 'diagnose',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ profile: parts[2] }),
        raw,
      };
    case 'restart':
      return {
        actionProfile: 'restart',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ service: parts[2] }),
        raw,
      };
    case 'deploy':
      return {
        actionProfile: 'deploy',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ app: parts[2], releaseId: parts[3] }),
        raw,
      };
    case 'rollback':
      return {
        actionProfile: 'rollback',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ app: parts[2], releaseId: parts[3] }),
        raw,
      };
    case 'maintenance':
      return {
        actionProfile: 'maintenance',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ state: parts[2] }),
        raw,
      };
    case 'emergency-stop':
    case 'emergency_stop':
      return {
        actionProfile: 'emergency-stop',
        target: parts[1] ?? DEFAULT_TARGET(),
        args: cleanArgs({ service: parts[2] }),
        raw,
      };
    case 'health':
    case 'health_check':
      return { actionProfile: 'status', target: parts[1] ?? DEFAULT_TARGET(), args: {}, raw };
    default:
      return null;
  }
}

function cleanArgs(args: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(args).filter(([, v]) => v !== undefined && v !== '') as Array<[string, string]>,
  );
}