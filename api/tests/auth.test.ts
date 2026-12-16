import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  buildApp,
  cookieHeader,
  credentials,
  db,
  newUser,
  readCookies,
  resetDb,
  send,
} from './helpers.js';

let app: ReturnType<typeof buildApp>;

beforeEach(async () => {
  await resetDb();
  app = buildApp();
});

afterAll(async () => {
  await db.$disconnect();
});

async function register() {
  const res = await send(app, 'post', '/auth/register').send(newUser).expect(201);
  return readCookies(res);
}

const login = (password = credentials.password) =>
  send(app, 'post', '/auth/login').send({ ...credentials, password });

/** Moves "used" timestamps back so a replay falls outside the race window. */
const ageUsedTokens = () =>
  db.refreshToken.updateMany({
    where: { usedAt: { not: null } },
    data: { usedAt: new Date(Date.now() - 60_000) },
  });

describe('register', () => {
  it('creates a user and sets protected cookies without exposing tokens', async () => {
    const res = await send(app, 'post', '/auth/register').send(newUser).expect(201);

    expect(res.body.data).toMatchObject({ email: newUser.email, platformRole: 'USER' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
    expect(Object.keys(res.body)).toEqual(['data']);

    const header = res.headers['set-cookie'] as unknown as string[];
    const cookie = (name: string) => header.find((line) => line.startsWith(`${name}=`));
    expect(cookie('access_token')).toMatch(/Path=\/api;.*HttpOnly.*SameSite=Lax/);
    expect(cookie('refresh_token')).toMatch(/Path=\/api\/v1\/auth;.*HttpOnly/);
    expect(cookie('csrf_token')).not.toContain('HttpOnly');
  });

  it('stores only hashes of the password and refresh token', async () => {
    const cookies = await register();
    const user = await db.user.findUniqueOrThrow({ where: { email: newUser.email } });
    const token = await db.refreshToken.findFirstOrThrow();

    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(token.tokenHash).not.toBe(cookies.refresh_token);
  });

  it('ignores an attempt to choose a role', async () => {
    const res = await send(app, 'post', '/auth/register')
      .send({ ...newUser, platformRole: 'SUPER_ADMIN' })
      .expect(201);
    expect(res.body.data.platformRole).toBe('USER');
  });

  it('rejects a duplicate email regardless of letter case', async () => {
    await register();
    const res = await send(app, 'post', '/auth/register')
      .send({ ...newUser, email: 'SARA@Example.com' })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('reports invalid fields', async () => {
    const res = await send(app, 'post', '/auth/register')
      .send({ ...newUser, password: 'short' })
      .expect(422);
    expect(res.body.error.details).toEqual([expect.objectContaining({ path: 'password' })]);
  });

  it('rejects malformed JSON', async () => {
    const res = await send(app, 'post', '/auth/register')
      .set('Content-Type', 'application/json')
      .send('{bad')
      .expect(400);
    expect(res.body.error.code).toBe('BAD_JSON');
  });
});

describe('login', () => {
  it('signs in with correct credentials', async () => {
    await register();
    const res = await login().expect(200);
    expect(readCookies(res).access_token).toBeTruthy();
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register();
    const wrong = await login('wrong-password-here').expect(401);
    const unknown = await send(app, 'post', '/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever-password' })
      .expect(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('refuses a deactivated user and cuts off their open session', async () => {
    const cookies = await register();
    await db.user.update({ where: { email: newUser.email }, data: { isActive: false } });

    await login().expect(401);
    await send(app, 'get', '/auth/me', cookies).expect(401);
  });

  it('limits repeated failures', async () => {
    await register();
    for (let attempt = 0; attempt < 10; attempt++) await login('wrong-password-here').expect(401);
    await login('wrong-password-here').expect(429);
  });
});

describe('CSRF protection', () => {
  it('rejects unsafe requests from another or missing origin', async () => {
    await request(app).post('/api/v1/auth/login').send(credentials).expect(403);
    await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send(credentials)
      .expect(403);
  });

  it('requires the CSRF header on signed-in changes', async () => {
    const cookies = await register();
    const res = await send(app, 'post', '/auth/logout', cookies)
      .set('X-CSRF-Token', 'forged')
      .expect(403);
    expect(res.body.error.code).toBe('BAD_CSRF');
    await send(app, 'get', '/auth/me', cookies).expect(200);
  });
});

describe('refresh', () => {
  it('rotates the refresh token', async () => {
    const first = await register();
    const res = await send(app, 'post', '/auth/refresh', first).expect(200);
    const second = readCookies(res);

    expect(second.refresh_token).not.toBe(first.refresh_token);
    await send(app, 'get', '/auth/me', second).expect(200);
  });

  it('only rejects a replay inside the race window', async () => {
    const first = await register();
    const second = readCookies(await send(app, 'post', '/auth/refresh', first).expect(200));

    const replay = await send(app, 'post', '/auth/refresh', first).expect(401);
    expect(replay.body.error.code).toBe('REFRESH_RACE');
    expect(replay.headers['set-cookie']).toBeUndefined();
    await send(app, 'get', '/auth/me', second).expect(200);
  });

  it('revokes the whole session when an old token is reused later', async () => {
    const first = await register();
    const second = readCookies(await send(app, 'post', '/auth/refresh', first).expect(200));
    await ageUsedTokens();

    await send(app, 'post', '/auth/refresh', first).expect(401);
    await send(app, 'get', '/auth/me', second).expect(401);
    await send(app, 'post', '/auth/refresh', second).expect(401);
  });

  it('requires a matching CSRF token', async () => {
    const cookies = await register();
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', cookieHeader(cookies))
      .expect(403);
  });

  it('rejects an expired token', async () => {
    const cookies = await register();
    await db.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await send(app, 'post', '/auth/refresh', cookies).expect(401);
  });
});

describe('sessions and account', () => {
  it('logout ends the session immediately', async () => {
    const cookies = await register();
    await send(app, 'post', '/auth/logout', cookies).expect(204);
    await send(app, 'get', '/auth/me', cookies).expect(401);
  });

  it('logout-all ends every session', async () => {
    const first = await register();
    const second = readCookies(await login().expect(200));

    await send(app, 'post', '/auth/logout-all', first).expect(204);
    await send(app, 'get', '/auth/me', second).expect(401);
  });

  it('lists sessions and revokes another device', async () => {
    const first = await register();
    const second = readCookies(await login().expect(200));

    const list = await send(app, 'get', '/auth/sessions', first).expect(200);
    expect(list.body.data).toHaveLength(2);
    const other = list.body.data.find((s: { current: boolean }) => !s.current);

    await send(app, 'delete', `/auth/sessions/${other.id}`, first).expect(204);
    await send(app, 'get', '/auth/me', second).expect(401);
    await send(app, 'get', '/auth/me', first).expect(200);
  });

  it('does not let one user revoke the session of another', async () => {
    const sara = await register();
    const res = await send(app, 'post', '/auth/register')
      .send({ ...newUser, email: 'omar@example.com' })
      .expect(201);
    const list = await send(app, 'get', '/auth/sessions', readCookies(res)).expect(200);

    await send(app, 'delete', `/auth/sessions/${list.body.data[0].id}`, sara).expect(404);
    await send(app, 'get', '/auth/me', readCookies(res)).expect(200);
  });

  it('changing the password signs out other devices only', async () => {
    const first = await register();
    const second = readCookies(await login().expect(200));

    await send(app, 'put', '/auth/me/password', first)
      .send({ currentPassword: 'not-the-password', newPassword: 'a-brand-new-password' })
      .expect(422);
    await send(app, 'put', '/auth/me/password', first)
      .send({ currentPassword: credentials.password, newPassword: 'a-brand-new-password' })
      .expect(204);

    await send(app, 'get', '/auth/me', first).expect(200);
    await send(app, 'get', '/auth/me', second).expect(401);
    await login().expect(401);
    await login('a-brand-new-password').expect(200);
  });

  it('updates only the allowed profile fields', async () => {
    const cookies = await register();
    const res = await send(app, 'patch', '/auth/me', cookies)
      .send({ firstName: 'Sarah', lastName: 'H', email: 'x@example.com', isActive: false })
      .expect(200);
    expect(res.body.data).toMatchObject({ firstName: 'Sarah', email: newUser.email });
  });
});

describe('general', () => {
  it('reports health', async () => {
    await send(app, 'get', '/health').expect(200);
  });

  it('answers unknown routes with the standard error shape', async () => {
    const res = await send(app, 'get', '/nope').expect(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_FOUND', requestId: expect.any(String) });
  });
});
