/**
 * Four-tier risk model aligned with docs/DISCORD_BOT.md — shared by mobile, watch, and Discord.
 */
export type RiskLevel = 0 | 1 | 2 | 3;

export type ApprovalTierLabel =
  | 'level_0_green'
  | 'level_1_orange'
  | 'level_2_red_orange'
  | 'level_3_red';

export interface RiskAssessment {
  level: RiskLevel;
  tier: ApprovalTierLabel;
  /** Maps to voice map `approval` field for clients. */
  approval: 'none' | 'gated';
  requiresConfirm: boolean;
  requiresConfirmToken: boolean;
  summary: string;
}

const LEVEL_3_PATTERNS = [
  /\b(drop|destroy|wipe)\s+(the\s+)?database\b/i,
  /\bdelete\s+all\b/i,
  /\bremove\s+user\b/i,
  /\bemergency[\s-]?stop\b/i,
];

const LEVEL_2_PATTERNS = [
  /\bdelete\b/i,
  /\bremove\b/i,
  /\bpublish\b/i,
  /\bproduction\s+deploy\b/i,
  /\brollback\b/i,
  /\bexternal\s+messages?\b/i,
];

export function assessVoiceIntentRisk(input: {
  intent: string;
  approval: 'none' | 'gated';
  actionDescription: string;
  transcript: string;
  requireConfirmFor: string[];
}): RiskAssessment {
  const text = `${input.transcript} ${input.actionDescription}`.toLowerCase();

  for (const pattern of LEVEL_3_PATTERNS) {
    if (pattern.test(text)) {
      return tierResult(3, input.approval);
    }
  }

  for (const phrase of input.requireConfirmFor) {
    if (phrase && text.includes(phrase.toLowerCase())) {
      if (input.approval === 'gated') {
        return tierResult(2, 'gated');
      }
      return tierResult(2, input.approval);
    }
  }

  for (const pattern of LEVEL_2_PATTERNS) {
    if (pattern.test(text)) {
      return tierResult(2, input.approval === 'none' ? 'gated' : input.approval);
    }
  }

  if (input.approval === 'gated') {
    return tierResult(1, 'gated');
  }

  return tierResult(0, 'none');
}

function tierResult(level: RiskLevel, approval: 'none' | 'gated'): RiskAssessment {
  const tier: ApprovalTierLabel =
    level === 0
      ? 'level_0_green'
      : level === 1
        ? 'level_1_orange'
        : level === 2
          ? 'level_2_red_orange'
          : 'level_3_red';

  return {
    level,
    tier,
    approval: level === 0 ? 'none' : 'gated',
    requiresConfirm: level >= 1,
    requiresConfirmToken: level >= 3,
    summary:
      level === 0
        ? 'Level 0 Green — no confirmation required'
        : level === 1
          ? 'Level 1 Orange — Approve or Deny'
          : level === 2
            ? 'Level 2 Red-Orange — explicit approval required'
            : 'Level 3 Red — confirmation token plus approval required',
  };
}

export function mapOpsProfileToRisk(actionProfile: string): RiskAssessment {
  const writeProfiles = new Set([
    'restart',
    'deploy',
    'rollback',
    'maintenance',
    'emergency-stop',
  ]);
  if (actionProfile === 'emergency-stop') {
    return tierResult(3, 'gated');
  }
  if (writeProfiles.has(actionProfile)) {
    return tierResult(2, 'gated');
  }
  return tierResult(0, 'none');
}