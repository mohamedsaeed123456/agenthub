import { idParamsSchema, listUsersQuerySchema, updateUserSchema } from '../../contracts/index.js';
import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import type { UsersController } from './users.controller.js';

export function usersRouter(controller: UsersController, protect: RequestHandler[]): Router {
  const router = Router();
  router.use(...protect);

  router.get('/', validate({ query: listUsersQuerySchema }), controller.list);
  router.get('/:id', validate({ params: idParamsSchema }), controller.get);
  router.patch(
    '/:id',
    validate({ params: idParamsSchema, body: updateUserSchema }),
    controller.update,
  );

  return router;
}
