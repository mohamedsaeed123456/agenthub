import { Router, type RequestHandler } from 'express';
import { oauthConsentSchema } from '../../contracts/index.js';
import { validate } from '../../middleware/validate.js';
import type { OAuthController } from './oauth.controller.js';

export function oauthAppRouter(controller: OAuthController, protect: RequestHandler[]) {
  const router = Router();

  router.get('/info', ...protect, controller.info);
  router.get('/pending/:requestId', ...protect, controller.pending);
  router.post(
    '/consent',
    ...protect,
    validate({ body: oauthConsentSchema }),
    controller.consent,
  );
  router.get('/connections', ...protect, controller.connections);
  router.delete('/connections/:clientId', ...protect, controller.revoke);
  router.get('/invocations', ...protect, controller.invocations);

  return router;
}
