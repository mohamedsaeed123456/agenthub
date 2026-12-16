import request, { type Response } from 'supertest';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createDb } from '../src/db/client.js';
import { createLogger } from '../src/shared/logger.js';

export const env = loadEnv();
export const db = createDb(env.DATABASE_URL);
export const ORIGIN = env.APP_ORIGIN;

/** A new app per test, so rate limit counters start at zero. */
export const buildApp = () => createApp({ db, env, logger: createLogger('silent') });

export const resetDb = () => db.$executeRaw`TRUNCATE TABLE users CASCADE`;

export const credentials = { email: 'sara@example.com', password: 'correct-horse-battery' };
export const newUser = { ...credentials, firstName: 'Sara', lastName: 'Haddad' };

/** A minimal cookie jar, so tests can also replay old cookies on purpose. */
export function readCookies(res: Response) {
  const header = res.headers['set-cookie'] as unknown as string[] | undefined;
  return Object.fromEntries(
    (header ?? []).map((line) => {
      const [pair = ''] = line.split(';');
      const index = pair.indexOf('=');
      return [pair.slice(0, index), pair.slice(index + 1)];
    }),
  ) as Record<string, string>;
}

export const cookieHeader = (cookies: Record<string, string>) =>
  Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');

export function send(
  app: ReturnType<typeof buildApp>,
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  cookies: Record<string, string> = {},
) {
  const agent = request(app);
  return agent[method](`/api/v1${path}`)
    .set('Origin', ORIGIN)
    .set('Cookie', cookieHeader(cookies))
    .set('X-CSRF-Token', cookies.csrf_token ?? '');
}
