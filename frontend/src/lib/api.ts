const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

let authToken: string | null = null;
let handleUnauthorized: () => void = () => {};

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Called when the API rejects our token (for example, it expired). */
export function onUnauthorized(handler: () => void): void {
  handleUnauthorized = handler;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

/** Small fetch wrapper: adds JSON and auth headers and turns API errors into readable messages. */
export async function api<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      'Can’t reach the server. If it was asleep it can take up to a minute to wake up, so try again shortly.',
    );
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && authToken) handleUnauthorized();
    throw new ApiError(response.status, data?.message ?? `Request failed with status ${response.status}`);
  }
  return data as T;
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}
