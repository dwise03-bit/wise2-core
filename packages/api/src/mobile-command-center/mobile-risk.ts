export type ApprovalLevel = 0 | 1 | 2 | 3;

export interface RiskAssessment {
  level: ApprovalLevel;
  intent: string;
  requiresFaceId: boolean;
  requiresConfirmToken: boolean;
  label: string;
}

const GATED_INTENTS = new Set([
  'pipeline.advance',
  'blockages.resolve',
  'soundlab.ingest',
  'discord.post',
]);

const INTENT_PATTERNS: Array<{ pattern: RegExp; intent: string; level: ApprovalLevel }> = [
  { pattern: /\b(status|health|uptime|nodes?|gpu)\b/i, intent: 'system.status', level: 0 },
  { pattern: /\b(discord|channel|message)\b/i, intent: 'discord.read', level: 0 },
  { pattern: /\b(restart|reboot|reload)\b/i, intent: 'ops.restart', level: 2 },
  { pattern: /\b(deploy|production|rollback)\b/i, intent: 'ops.deploy', level: 3 },
  { pattern: /\b(pipeline\.advance|advance pipeline)\b/i, intent: 'pipeline.advance', level: 2 },
  { pattern: /\b(blockages?\.resolve|resolve blockages?)\b/i, intent: 'blockages.resolve', level: 2 },
  { pattern: /\b(soundlab\.ingest|ingest soundlab)\b/i, intent: 'soundlab.ingest', level: 2 },
  { pattern: /\b(post|send).*(discord|channel)\b/i, intent: 'discord.post', level: 2 },
];

const LEVEL_LABELS: Record<ApprovalLevel, string> = {
  0: 'Level 0 · read-only',
  1: 'Level 1 · reversible',
  2: 'Level 2 · mutating',
  3: 'Level 3 · destructive',
};

export function assessCommandRisk(text: string): RiskAssessment {
  const trimmed = text.trim();
  const firstToken = trimmed.split(/\s+/)[0]?.toLowerCase() ?? '';
  if (GATED_INTENTS.has(firstToken)) {
    return buildAssessment(firstToken, 2);
  }
  for (const { pattern, intent, level } of INTENT_PATTERNS) {
    if (pattern.test(trimmed)) {
      return buildAssessment(intent, level);
    }
  }
  return buildAssessment('hermes.chat', 1);
}

function buildAssessment(intent: string, level: ApprovalLevel): RiskAssessment {
  const requiresConfirmToken =
    GATED_INTENTS.has(intent) || level >= 2;
  return {
    level,
    intent,
    requiresFaceId: level >= 2,
    requiresConfirmToken,
    label: LEVEL_LABELS[level],
  };
}

export function canAutoExecute(level: ApprovalLevel): boolean {
  return level <= 1;
}