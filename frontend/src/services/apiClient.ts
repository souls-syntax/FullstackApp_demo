/**
 * Base fetch wrapper for the TestNexus Spring Boot backend.
 * Handles the JWT (attach on every request, clear on 401), JSON (de)serialization, 
 * and turns non-2xx responses into thrown Errors with the backend's message when available.
 */

export const API_BASE: string =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'http://localhost:8080/api';

const TOKEN_KEY = 'testnexus_token';
const REFRESH_TOKEN_KEY = 'testnexus_refresh_token';

export const getToken = (): string | null => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (token: string): void => {
  try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
};
export const clearToken = (): void => {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(REFRESH_TOKEN_KEY); } catch { /* ignore */ }
};
export const getRefreshToken = (): string | null => {
  try { return localStorage.getItem(REFRESH_TOKEN_KEY); } catch { return null; }
};
export const setRefreshToken = (token: string): void => {
  try { localStorage.setItem(REFRESH_TOKEN_KEY, token); } catch { /* ignore */ }
};

/** Thrown for any non-2xx response; carries the HTTP status and the backend's message when present. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiFetchOptions {
  method?: HttpMethod;
  /** Will be JSON.stringify'd. */
  body?: unknown;
  /** Attach the Bearer token if one is stored. Defaults to true. */
  auth?: boolean;
}

interface BackendErrorBody {
  error?: string;
  message?: string;
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Exchanges the stored refresh token for a new access token. Deduplicated so concurrent
 * 401s from several in-flight requests only trigger one actual refresh call.
 */
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) return null;
        const data = await res.json().catch(() => null) as { token?: string } | null;
        if (!data?.token) return null;
        setToken(data.token);
        return data.token;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

/** @param path - path under /api, e.g. '/exams' or '/auth/login' */
export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const isRefreshCall = path === '/auth/refresh-token';

  const doRequest = async (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    try {
      return await fetch(`${API_BASE}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError('Could not reach the TestNexus server. Is the backend running?', 0);
    }
  };

  let res = await doRequest(getToken());

  // A 401 on an authenticated request means the access token expired — try a silent refresh
  // and retry once before forcing the person back to the login screen.
  if (res.status === 401 && auth && !isRefreshCall) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      res = await doRequest(newToken);
    } else {
      clearToken();
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
  }
  if (res.status === 401) {
    clearToken();
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data: (T & BackendErrorBody) | null = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    throw new ApiError((data && (data.error || data.message)) || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export const apiGet = <T = unknown>(path: string): Promise<T> => apiFetch<T>(path, { method: 'GET' });
export const apiPost = <T = unknown>(path: string, body?: unknown): Promise<T> => apiFetch<T>(path, { method: 'POST', body });
export const apiPut = <T = unknown>(path: string, body?: unknown): Promise<T> => apiFetch<T>(path, { method: 'PUT', body });
export const apiPatch = <T = unknown>(path: string, body?: unknown): Promise<T> => apiFetch<T>(path, { method: 'PATCH', body });
export const apiDelete = <T = unknown>(path: string): Promise<T> => apiFetch<T>(path, { method: 'DELETE' });

/** For binary responses (PDF certificates, etc) — returns a Blob instead of parsed JSON. */
export async function apiGetBlob(path: string): Promise<Blob> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { method: 'GET', headers });
  } catch {
    throw new ApiError('Could not reach the TestNexus server. Is the backend running?', 0);
  }
  if (res.status === 401) { clearToken(); throw new ApiError('Your session has expired. Please sign in again.', 401); }
  if (!res.ok) {
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data: BackendErrorBody | null = isJson ? await res.json().catch(() => null) : null;
    throw new ApiError((data && (data.error || data.message)) || `Request failed (${res.status})`, res.status);
  }
  return res.blob();
}
