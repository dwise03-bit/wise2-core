import 'server-only';

import { getApiBaseUrl } from './oauth';
import { getWise2AccessToken } from './session';
import { SuiteApiError } from './suite-api';
import { wise2Fetch } from './wise2-api';

type SuiteInit = Omit<RequestInit, 'body'> & { body?: BodyInit | Record<string, unknown> | null };

function normalizeInit(init: SuiteInit = {}): RequestInit {
  const { body, headers: initHeaders, ...rest } = init;
  const headers = new Headers(initHeaders);
  let normalizedBody: BodyInit | undefined;
  if (body != null && typeof body === 'object' && !(body instanceof FormData)) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    normalizedBody = JSON.stringify(body);
  } else if (body != null) {
    normalizedBody = body as BodyInit;
  }
  return { ...rest, headers, body: normalizedBody, cache: 'no-store' };
}

/** Server components: call Nest hvac-suite directly (same paths as the Next proxy). */
export async function suiteFetchServer(path: string, init: SuiteInit = {}): Promise<Response> {
  const clean = path.replace(/^\//, '');
  const isPublic = clean.startsWith('public/');
  const token = await getWise2AccessToken();
  if (!isPublic && !token) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const normalized = normalizeInit(init);
  if (isPublic) {
    const url = `${getApiBaseUrl()}/hvac-suite/${clean}`;
    return fetch(url, normalized);
  }
  return wise2Fetch(`hvac-suite/${clean}`, token!, normalized);
}

export async function suiteJsonServer<T>(path: string, init: SuiteInit = {}): Promise<T> {
  const response = await suiteFetchServer(path, init);
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && 'message' in payload && String((payload as { message: unknown }).message)) ||
      `Suite request failed (${response.status})`;
    throw new SuiteApiError(message, response.status, payload);
  }
  return payload as T;
}

export { SuiteApiError };