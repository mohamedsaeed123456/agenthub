import type { CookieOptions, Response } from 'express';
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  CSRF_COOKIE,
  REFRESH_COOKIE,
} from './auth.constants.js';

const ACCESS_PATH = '/api';
const REFRESH_PATH = '/api/v1/auth';
const CSRF_PATH = '/';

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  csrfToken: string;
  sessionExpiresAt: Date;
}

export class AuthCookies {
  private readonly base: CookieOptions;

  constructor(secure: boolean) {
    this.base = { httpOnly: true, sameSite: 'lax', secure };
  }

  set(res: Response, tokens: IssuedTokens) {
    res.cookie(ACCESS_COOKIE, tokens.accessToken, {
      ...this.base,
      path: ACCESS_PATH,
      maxAge: ACCESS_TTL_SECONDS * 1000,
    });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      ...this.base,
      path: REFRESH_PATH,
      expires: tokens.refreshExpiresAt,
    });
    res.cookie(CSRF_COOKIE, tokens.csrfToken, {
      ...this.base,
      httpOnly: false,
      path: CSRF_PATH,
      expires: tokens.sessionExpiresAt,
    });
  }

  clear(res: Response) {
    res.clearCookie(ACCESS_COOKIE, { ...this.base, path: ACCESS_PATH });
    res.clearCookie(REFRESH_COOKIE, { ...this.base, path: REFRESH_PATH });
    res.clearCookie(CSRF_COOKIE, { ...this.base, httpOnly: false, path: CSRF_PATH });
  }
}
