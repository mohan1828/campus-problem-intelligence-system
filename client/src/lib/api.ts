const PROD_API_URL = 'https://campus-intelligence-api.onrender.com';
const LOCAL_API_URL = 'http://localhost:3001';

export function resolveApiUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    return PROD_API_URL;
  }
  return LOCAL_API_URL;
}

export const API_URL = resolveApiUrl();

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { timeoutMs = 25000, skipAuth = false, headers: customHeaders, body, ...rest } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(customHeaders || {});
  if (!skipAuth) {
    const token = localStorage.getItem('campus_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;
    const res = await fetch(url, {
      ...rest,
      headers,
      body,
      signal: controller.signal,
    });

    if (res.status === 401 && !skipAuth && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const contentType = res.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await res.json().catch(() => ({}))
      : await res.text().catch(() => '');

    if (!res.ok) {
      const msg =
        (typeof payload === 'object' && payload?.error) ||
        (typeof payload === 'string' && payload) ||
        `Request failed (${res.status})`;
      throw new Error(msg);
    }

    return payload as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'Server request timed out. If the Render backend is waking from sleep, please try again in a few seconds.'
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
