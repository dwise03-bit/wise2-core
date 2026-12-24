import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chatCompletionsDiagnose,
  discoverLocalModel,
  pickModelFromList,
  resetDiagnoseAiCircuitBreakersForTests,
  resolveConfiguredLocalModel,
  resolveLocalAiBaseUrl,
  runDiagnoseAiChain,
} from './field-diagnose-ai.ts';
import { isBlockedModelName, NON_COMMERCIAL_MODEL_PATTERNS } from './diagnostic-engine.ts';

test('isBlockedModelName rejects non-commercial defaults', () => {
  assert.equal(isBlockedModelName('qwen2.5-coder:3b'), true);
  assert.equal(isBlockedModelName('wise2-rea-fast'), true);
  assert.equal(isBlockedModelName('llama3.1:8b'), false);
  assert.equal(NON_COMMERCIAL_MODEL_PATTERNS.length >= 2, true);
});

test('resolveLocalAiBaseUrl trims trailing slashes', () => {
  assert.equal(
    resolveLocalAiBaseUrl({ WISE_LOCAL_AI_URL: 'http://wise2:11434/v1/' }),
    'http://wise2:11434/v1',
  );
});

test('resolveConfiguredLocalModel rejects blocked names', () => {
  assert.equal(
    resolveConfiguredLocalModel({ WISE_LOCAL_AI_MODEL: 'qwen2.5-coder:3b' }),
    null,
  );
  assert.equal(
    resolveConfiguredLocalModel({ WISE_LOCAL_AI_MODEL: 'llama3.1:8b-instruct' }),
    'llama3.1:8b-instruct',
  );
});

test('pickModelFromList skips blocked models', () => {
  assert.equal(pickModelFromList(['qwen2.5-coder:3b', 'mistral:latest']), 'mistral:latest');
});

test('discoverLocalModel filters model list', async () => {
  const fetchImpl: typeof fetch = async () => new Response(
    JSON.stringify({ data: [{ id: 'wise2-rea-fast' }, { id: 'llama3.1:8b' }] }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
  const model = await discoverLocalModel('http://local/v1', fetchImpl, 2_000);
  assert.equal(model, 'llama3.1:8b');
});

test('runDiagnoseAiChain prefers local then cloud', async () => {
  resetDiagnoseAiCircuitBreakersForTests();
  const calls: string[] = [];
  const goodJson = JSON.stringify({
    likelyCause: 'Test',
    confidence: 80,
    reasoning: 'Because',
    checks: ['a'],
    parts: ['b'],
    safety: 'Lock out',
    customerSummary: 'We will test',
  });

  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    if (url.includes('/models')) {
      return new Response(JSON.stringify({ data: [{ id: 'llama3.1:8b' }] }), { status: 200 });
    }
    if (url.includes('local.test')) {
      return new Response(
        JSON.stringify({ choices: [{ message: { content: goodJson } }] }),
        { status: 200 },
      );
    }
    if (url.includes('api.openai.com')) {
      return new Response(JSON.stringify({ choices: [{ message: { content: goodJson } }] }), { status: 200 });
    }
    return new Response('not found', { status: 404 });
  };

  const env = {
    WISE_LOCAL_AI_URL: 'http://local.test/v1',
    OPENAI_API_KEY: 'sk-test',
  };

  const attempt = await runDiagnoseAiChain(
    {
      symptoms: 'warm air',
      complaint: 'no cooling',
      equipment: 'Carrier 48TC',
      measurements: [],
    },
    { env, fetchImpl, now: 1_000 },
  );

  assert.equal(attempt.engine, 'local-ai');
  assert.equal(attempt.result?.likelyCause, 'Test');
  assert.ok(calls.some((url) => url.includes('local.test')));
  assert.ok(!calls.some((url) => url.includes('api.openai.com')));
});

test('runDiagnoseAiChain falls back to cloud when local fails', async () => {
  resetDiagnoseAiCircuitBreakersForTests();
  const goodJson = JSON.stringify({
    likelyCause: 'Cloud',
    confidence: 70,
    reasoning: 'Cloud reason',
    checks: [],
    parts: [],
    safety: 'Safe',
    customerSummary: 'Summary',
  });

  const fetchImpl: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('/models')) {
      return new Response(JSON.stringify({ data: [{ id: 'llama3.1:8b' }] }), { status: 200 });
    }
    if (url.includes('local.test')) {
      return new Response('error', { status: 500 });
    }
    if (url.includes('api.openai.com')) {
      return new Response(
        JSON.stringify({ choices: [{ message: { content: goodJson } }] }),
        { status: 200 },
      );
    }
    return new Response('not found', { status: 404 });
  };

  const attempt = await runDiagnoseAiChain(
    {
      symptoms: 'ice',
      complaint: 'frozen coil',
      equipment: 'Trane',
      measurements: [],
    },
    {
      env: {
        WISE_LOCAL_AI_URL: 'http://local.test/v1',
        OPENAI_API_KEY: 'sk-test',
      },
      fetchImpl,
      now: 2_000,
    },
  );

  assert.equal(attempt.engine, 'cloud-ai');
  assert.equal(attempt.result?.likelyCause, 'Cloud');
});

test('chatCompletionsDiagnose rejects malformed JSON payloads', async () => {
  const fetchImpl: typeof fetch = async () => new Response(
    JSON.stringify({ choices: [{ message: { content: '{"likelyCause":"x"}' } }] }),
    { status: 200 },
  );
  const result = await chatCompletionsDiagnose({
    url: 'http://x/v1/chat/completions',
    apiKey: null,
    model: 'test',
    context: { symptoms: 'a', complaint: 'b', equipment: 'c', measurements: [] },
    timeoutMs: 1_000,
    fetchImpl,
  });
  assert.equal(result, null);
});