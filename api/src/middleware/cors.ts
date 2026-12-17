import type { RequestHandler } from 'express';

/**
 * Credentialed CORS for the SPA when it is hosted on a different origin
 * (e.g. Cloudflare Pages → Railway API).
 */
export function corsForApp(appOrigin: string): RequestHandler {
  const allowed = new URL(appOrigin).origin;

  return (req, res, next) => {
    const origin = req.get('origin');
    if (origin === allowed) {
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
      res.append('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}
