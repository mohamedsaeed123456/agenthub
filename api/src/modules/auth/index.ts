import type { RequestHandler, Router } from 'express';
import type { Env } from '../../config/env.js';
import type { Db } from '../../db/client.js';
import { UsersRepository } from '../users/index.js';
import { AuthController } from './auth.controller.js';
import { authenticate, csrfProtect } from './auth.middleware.js';
import { AuthRepository } from './auth.repository.js';
import { authRouter } from './auth.routes.js';
import { AuthService } from './auth.service.js';
import { cookieModeFromEnv } from './cookie-mode.js';
import { AuthCookies } from './cookies.js';
import { TokenService } from './tokens.js';

export { AuthService } from './auth.service.js';

export interface AuthModule {
  router: Router;
  service: AuthService;
  tokens: TokenService;
  /** Mount in front of any router that requires a signed-in user. */
  protect: RequestHandler[];
}

export function createAuthModule(db: Db, env: Env): AuthModule {
  const tokens = new TokenService(env.JWT_SECRET, env.CSRF_SECRET);
  const service = new AuthService(db, new UsersRepository(), new AuthRepository(), tokens);
  const cookies = new AuthCookies(cookieModeFromEnv(env));
  const controller = new AuthController(service, cookies, (res, sessionId) => {
    res.setHeader('X-CSRF-Token', tokens.csrfToken(sessionId));
  });
  const protect = [authenticate(service), csrfProtect(tokens)];

  return { router: authRouter(controller, protect), service, tokens, protect };
}
