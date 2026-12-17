import { rateLimit } from 'express-rate-limit';
import { AppError } from '../shared/errors.js';

const WINDOW_MS = 15 * 60 * 1000;

export function createRateLimit(limit: number, options: { skipSuccessful?: boolean } = {}) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessful ?? false,
    // CORS preflight must never be rate-limited (no CORS headers on 429 → browser fails).
    skip: (req) => req.method === 'OPTIONS',
    handler: (_req, _res, next) => {
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Try again later.'));
    },
  });
}
