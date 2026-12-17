import type { ApiErrorBody } from '@/shared/contracts';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retried?: boolean;
  }
}

/** Production: full API origin. Local: empty → Vite proxies `/api` to the API. */
function apiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL as string | undefined;
  if (!raw?.trim()) return '/api/v1';
  return `${raw.replace(/\/$/, '')}/api/v1`;
}

let csrfToken: string | null = null;

export const http = axios.create({
  baseURL: apiBaseUrl(),
  withCredentials: true,
  xsrfCookieName: 'csrf_token',
  xsrfHeaderName: 'X-CSRF-Token',
});

http.interceptors.request.use((config) => {
  if (csrfToken) {
    config.headers.set('X-CSRF-Token', csrfToken);
  }
  return config;
});

http.interceptors.response.use((response) => {
  const next = response.headers['x-csrf-token'];
  if (typeof next === 'string' && next) csrfToken = next;
  return response;
});

/** A 401 from these means "wrong credentials" or "no session", never "please refresh". */
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh'];

let refreshing: Promise<void> | null = null;
let sessionExpired: () => void = () => {};

export function onSessionExpired(handler: () => void) {
  sessionExpired = handler;
}

export function clearCsrfToken() {
  csrfToken = null;
}

export function errorCode(error: unknown) {
  return axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.error?.code : undefined;
}

async function refreshSession() {
  try {
    await http.post('/auth/refresh');
  } catch (error) {
    // Another tab refreshed first: the browser has the new cookies, so carry on.
    if (errorCode(error) === 'REFRESH_RACE') {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return;
    }
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearCsrfToken();
      sessionExpired();
    }
    throw error;
  }
}

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config: InternalAxiosRequestConfig | undefined = error.config;

  if (
    error.response?.status !== 401 ||
    !config ||
    config._retried ||
    NO_REFRESH.includes(config.url ?? '')
  ) {
    throw error;
  }

  config._retried = true;
  refreshing ??= refreshSession().finally(() => (refreshing = null));
  await refreshing;
  return http(config);
});
