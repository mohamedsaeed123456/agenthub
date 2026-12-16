import type { RequestHandler } from 'express';
import { ForbiddenError } from '../shared/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Browsers always send Origin on unsafe requests, so a missing one is rejected too. */
export function originCheck(allowedOrigin: string): RequestHandler {
  const allowed = new URL(allowedOrigin).origin;

  return (req, _res, next) => {
    if (!SAFE_METHODS.has(req.method) && req.get('origin') !== allowed) {
      throw new ForbiddenError('Request origin is not allowed', 'BAD_ORIGIN');
    }
    next();
  };
}
