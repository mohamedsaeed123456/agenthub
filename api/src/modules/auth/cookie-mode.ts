import type { Env } from '../../config/env.js';

export interface CookieMode {
  secure: boolean;
  sameSite: 'lax' | 'none';
}

/**
 * Same-origin (or local Vite proxy): Lax + non-secure.
 * Split deploy (SPA origin ≠ public API origin) in production: None + Secure
 * so the browser sends cookies on cross-site XHR to Railway.
 */
export function cookieModeFromEnv(env: Env): CookieMode {
  if (env.NODE_ENV !== 'production') {
    return { secure: false, sameSite: 'lax' };
  }

  const appOrigin = new URL(env.APP_ORIGIN).origin;
  const apiOrigin = env.MCP_ISSUER_URL
    ? new URL(env.MCP_ISSUER_URL).origin
    : appOrigin;
  const crossSite = appOrigin !== apiOrigin;

  return {
    secure: true,
    sameSite: crossSite ? 'none' : 'lax',
  };
}
