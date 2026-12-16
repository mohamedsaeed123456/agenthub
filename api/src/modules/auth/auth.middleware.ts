import type { RequestHandler } from 'express';
import { getAuth } from '../../shared/auth-context.js';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors.js';
import { ACCESS_COOKIE, CSRF_COOKIE, CSRF_HEADER } from './auth.constants.js';
import type { AuthService } from './auth.service.js';
import type { TokenService } from './tokens.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function authenticate(auth: AuthService): RequestHandler {
  return async (req, res, next) => {
    const token: unknown = req.cookies[ACCESS_COOKIE];
    const context = typeof token === 'string' ? await auth.authenticate(token) : null;
    if (!context) throw new UnauthorizedError();

    res.locals.auth = context;
    next();
  };
}

export function csrfProtect(tokens: TokenService): RequestHandler {
  return (req, res, next) => {
    if (
      !SAFE_METHODS.has(req.method) &&
      !tokens.isValidCsrf(getAuth(res).sessionId, req.get(CSRF_HEADER), req.cookies[CSRF_COOKIE])
    ) {
      throw new ForbiddenError('Invalid CSRF token', 'BAD_CSRF');
    }
    next();
  };
}
