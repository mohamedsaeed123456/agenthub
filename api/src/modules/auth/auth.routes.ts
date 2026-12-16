import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  sessionParamsSchema,
  updateProfileSchema,
} from '../../contracts/index.js';
import { Router, type RequestHandler } from 'express';
import { createRateLimit } from '../../middleware/rate-limit.js';
import { validate } from '../../middleware/validate.js';
import type { AuthController } from './auth.controller.js';

/** `protect` is authentication plus CSRF, applied per route because some routes are public. */
export function authRouter(controller: AuthController, protect: RequestHandler[]): Router {
  const router = Router();
  const loginLimit = createRateLimit(10, { skipSuccessful: true });
  const passwordLimit = createRateLimit(10, { skipSuccessful: true });
  const registerLimit = createRateLimit(20);
  const refreshLimit = createRateLimit(100);

  router.post('/register', registerLimit, validate({ body: registerSchema }), controller.register);
  router.post('/login', loginLimit, validate({ body: loginSchema }), controller.login);
  router.post('/refresh', refreshLimit, controller.refresh);

  router.post('/logout', protect, controller.logout);
  router.post('/logout-all', protect, controller.logoutAll);

  router.get('/me', protect, controller.me);
  router.patch('/me', protect, validate({ body: updateProfileSchema }), controller.updateMe);
  router.put(
    '/me/password',
    protect,
    passwordLimit,
    validate({ body: changePasswordSchema }),
    controller.changePassword,
  );

  router.get('/sessions', protect, controller.listSessions);
  router.delete(
    '/sessions/:sessionId',
    protect,
    validate({ params: sessionParamsSchema }),
    controller.revokeSession,
  );

  return router;
}
