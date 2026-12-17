import type { RequestHandler } from 'express';

/** Normalize to scheme://host[:port] with no trailing slash/path. */
export function normalizeOrigin(value: string): string {
  return new URL(value).origin;
}

/**
 * Credentialed CORS for the SPA when it is hosted on a different origin
 * (e.g. Cloudflare Pages → Railway API). Mount early so preflight and errors
 * still get Access-Control-* headers.
 */
export function corsForApp(appOrigin: string): RequestHandler {
  const allowed = normalizeOrigin(appOrigin);

  return (req, res, next) => {
    const origin = req.get('origin');
    if (origin && normalizeOrigin(origin) === allowed) {
      res.setHeader('Access-Control-Allow-Origin', allowed);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, X-CSRF-Token, X-Request-Id',
      );
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      );
      res.setHeader('Access-Control-Expose-Headers', 'X-CSRF-Token, X-Request-Id');
      res.setHeader('Access-Control-Max-Age', '86400');
      res.append('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}
