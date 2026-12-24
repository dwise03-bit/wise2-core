import { webBasePath } from './hvac-public';

export class SuiteApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'SuiteApiError';
  }
}

/** Browser or RSC-relative path to the Next suite proxy (`/api/suite/...`). */
export function suiteProxyUrl(path: string): string {
  const clean = path.replace(/^\//, '');
  const base = webBasePath();
  return `${base}/api/suite/${clean}`;
}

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

/** Client components: session cookie is sent via credentials. */
export async function suiteFetch(path: string, init: SuiteInit = {}): Promise<Response> {
  return fetch(suiteProxyUrl(path), {
    ...normalizeInit(init),
    credentials: 'include',
  });
}

/** Parse JSON or throw SuiteApiError with upstream status. */
export async function suiteJson<T>(path: string, init: SuiteInit = {}): Promise<T> {
  const response = await suiteFetch(path, init);
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && 'message' in payload && String((payload as { message: unknown }).message)) ||
      (payload && typeof payload === 'object' && 'error' in payload && String((payload as { error: unknown }).error)) ||
      `Suite request failed (${response.status})`;
    throw new SuiteApiError(message, response.status, payload);
  }
  return payload as T;
}