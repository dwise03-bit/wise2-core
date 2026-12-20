import type { Measurement } from './measurements.ts';
import type { DiagnosticEngine } from './diagnostic-engine.ts';
import { isBlockedModelName } from './diagnostic-engine.ts';

export type DiagnosticResult = {
  likelyCause: string;
  confidence: number;
  reasoning: string;
  checks: string[];
  parts: string[];
  safety: string;
  customerSummary: string;
};

export type DiagnoseAiContext = {
  symptoms: string;
  complaint: string;
  equipment: string;
  measurements: Measurement[];
};

type FetchLike = typeof fetch;

export type DiagnoseAiAttempt = {
  result: DiagnosticResult | null;
  engine: DiagnosticEngine | null;
  model?: string;
};

const SYSTEM_PROMPT =
  'You are an HVAC field diagnostic copilot. Never invent measurements, equipment data, or work-order facts. Never treat missing, stale, demo, or calculated values as live tool readings. If data is insufficient, say INSUFFICIENT DATA and recommend the next measurement. Separate supporting evidence from contradicting evidence. Return only JSON with keys likelyCause, confidence (0-100), reasoning, checks (string array), parts (string array), safety, customerSummary.';

let cloudUnavailableUntil = 0;
let localUnavailableUntil = 0;

export function resetDiagnoseAiCircuitBreakersForTests(): void {
  cloudUnavailableUntil = 0;
  localUnavailableUntil = 0;
}

function isDiagnosticResult(value: unknown): value is DiagnosticResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as Record<string, unknown>;
  return typeof result.likelyCause === 'string'
    && typeof result.confidence === 'number'
    && typeof result.reasoning === 'string'
    && Array.isArray(result.checks)
    && result.checks.every((item) => typeof item === 'string')
    && Array.isArray(result.parts)
    && result.parts.every((item) => typeof item === 'string')
    && typeof result.safety === 'string'
    && typeof result.customerSummary === 'string';
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

type EnvLike = Record<string, string | undefined>;

export function resolveLocalAiBaseUrl(env: EnvLike = process.env): string | null {
  const raw = env.WISE_LOCAL_AI_URL?.trim();
  if (!raw) return null;
  return normalizeBaseUrl(raw);
}

export function resolveCloudOpenAiUrl(env: EnvLike = process.env): string {
  const custom = env.WISE_CLOUD_AI_URL?.trim();
  if (custom) return `${normalizeBaseUrl(custom)}/chat/completions`;
  return 'https://api.openai.com/v1/chat/completions';
}

export function resolveConfiguredLocalModel(env: EnvLike = process.env): string | null {
  const model = env.WISE_LOCAL_AI_MODEL?.trim();
  if (!model || isBlockedModelName(model)) return null;
  return model;
}

export function resolveCloudModel(env: EnvLike = process.env): string {
  const model = env.WISE_HVAC_AI_MODEL?.trim() || env.WISE_CLOUD_AI_MODEL?.trim();
  return model && !isBlockedModelName(model) ? model : 'gpt-4o-mini';
}

export function pickModelFromList(models: string[]): string | null {
  for (const name of models) {
    if (!isBlockedModelName(name)) return name;
  }
  return null;
}

export async function discoverLocalModel(
  baseUrl: string,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(`${baseUrl}/models`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;
    const payload = await response.json() as { data?: Array<{ id?: string }> };
    const ids = (payload.data || [])
      .map((row) => (typeof row.id === 'string' ? row.id : ''))
      .filter(Boolean);
    return pickModelFromList(ids);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveLocalModel(
  baseUrl: string,
  env: EnvLike,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<string | null> {
  const configured = resolveConfiguredLocalModel(env);
  if (configured) return configured;
  const discovered = await discoverLocalModel(baseUrl, fetchImpl, Math.min(timeoutMs, 4_000));
  if (discovered) return discovered;
  const fallback = env.WISE_LOCAL_AI_DEFAULT_MODEL?.trim();
  if (fallback && !isBlockedModelName(fallback)) return fallback;
  return null;
}

function buildUserPayload(context: DiagnoseAiContext): string {
  return JSON.stringify({
    equipment: context.equipment,
    complaint: context.complaint,
    observedSymptomsAndMeasurements: context.symptoms,
    verifiedMeasurements: context.measurements.filter((item) => item.value !== null),
  });
}

export async function chatCompletionsDiagnose(
  options: {
    url: string;
    apiKey: string | null;
    model: string;
    context: DiagnoseAiContext;
    timeoutMs: number;
    fetchImpl: FetchLike;
  },
): Promise<DiagnosticResult | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (options.apiKey) headers.Authorization = `Bearer ${options.apiKey}`;

    const response = await options.fetchImpl(options.url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: options.model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPayload(options.context) },
        ],
      }),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) return null;
    const result = JSON.parse(content) as unknown;
    return isDiagnosticResult(result) ? result : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runDiagnoseAiChain(
  context: DiagnoseAiContext,
  options?: {
    env?: EnvLike;
    fetchImpl?: FetchLike;
    now?: number;
  },
): Promise<DiagnoseAiAttempt> {
  const env = options?.env ?? process.env;
  const fetchImpl = options?.fetchImpl ?? fetch;
  const now = options?.now ?? Date.now();

  const localBase = resolveLocalAiBaseUrl(env);
  if (localBase && now >= localUnavailableUntil) {
    const localTimeout = Number(env.WISE_LOCAL_AI_TIMEOUT_MS || 8_000);
    const model = await resolveLocalModel(localBase, env, fetchImpl, localTimeout);
    if (model) {
      const localUrl = `${localBase}/chat/completions`;
      const localKey = env.WISE_LOCAL_AI_API_KEY?.trim() || null;
      const result = await chatCompletionsDiagnose({
        url: localUrl,
        apiKey: localKey,
        model,
        context,
        timeoutMs: localTimeout,
        fetchImpl,
      });
      if (result) return { result, engine: 'local-ai', model };
    }
    localUnavailableUntil = now + 2 * 60_000;
  }

  const cloudKey = env.OPENAI_API_KEY?.trim();
  if (cloudKey && now >= cloudUnavailableUntil) {
    const cloudTimeout = Number(env.WISE_CLOUD_AI_TIMEOUT_MS || 6_000);
    const result = await chatCompletionsDiagnose({
      url: resolveCloudOpenAiUrl(env),
      apiKey: cloudKey,
      model: resolveCloudModel(env),
      context,
      timeoutMs: cloudTimeout,
      fetchImpl,
    });
    if (result) return { result, engine: 'cloud-ai', model: resolveCloudModel(env) };
    cloudUnavailableUntil = now + 5 * 60_000;
  }

  return { result: null, engine: null };
}

export function aiProviderForEngine(engine: DiagnosticEngine): string {
  switch (engine) {
    case 'local-ai':
      return 'local';
    case 'cloud-ai':
      return 'openai';
    default:
      return 'verified-fallback';
  }
}