/** Which backend produced the field diagnosis narrative. */
export type DiagnosticEngine = 'local-ai' | 'cloud-ai' | 'offline-rules';

const ENGINE_LABEL: Record<DiagnosticEngine, string> = {
  'local-ai': 'Local AI',
  'cloud-ai': 'Cloud AI',
  'offline-rules': 'Offline Rules',
};

/** Models that must not be auto-selected (licensing / non-commercial). */
export const NON_COMMERCIAL_MODEL_PATTERNS = [
  /^qwen/i,
  /qwen2\.5-coder/i,
  /^wise2-rea-fast/i,
];

export function isBlockedModelName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return NON_COMMERCIAL_MODEL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function labelForDiagnosticEngine(engine: DiagnosticEngine | string | undefined): string {
  if (engine === 'local-ai' || engine === 'cloud-ai' || engine === 'offline-rules') {
    return ENGINE_LABEL[engine];
  }
  return legacyAiProviderLabel(engine);
}

function legacyAiProviderLabel(provider: string | undefined): string {
  switch (provider) {
    case 'openai':
      return ENGINE_LABEL['cloud-ai'];
    case 'local':
    case 'local-ai':
      return ENGINE_LABEL['local-ai'];
    case 'verified-fallback':
    case 'on-device':
    case 'offline-rules':
      return ENGINE_LABEL['offline-rules'];
    default:
      return provider ? String(provider) : ENGINE_LABEL['offline-rules'];
  }
}

export function resolveDiagnosticEngine(
  result: { diagnosticEngine?: string; aiProvider?: string } | null | undefined,
): DiagnosticEngine {
  const engine = result?.diagnosticEngine;
  if (engine === 'local-ai' || engine === 'cloud-ai' || engine === 'offline-rules') {
    return engine;
  }
  switch (result?.aiProvider) {
    case 'openai':
      return 'cloud-ai';
    case 'local':
      return 'local-ai';
    default:
      return 'offline-rules';
  }
}