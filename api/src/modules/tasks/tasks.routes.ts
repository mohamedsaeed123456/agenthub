import {
  createCommentSchema,
  createTaskSchema,
  idParamsSchema,
  listActivitiesQuerySchema,
  listCommentsQuerySchema,
  listTasksQuerySchema,
  taskCommentParamsSchema,
  updateCommentSchema,
  updateTaskSchema,
} from '../../contracts/index.js';
import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import type { TasksController } from './tasks.controller.js';

export function tasksRouter(controller: TasksController, protect: RequestHandler[]): Router {
  const router = Router();
  router.use(...protect);

  router.get('/stats/summary', controller.stats);
  router.get('/', validate({ query: listTasksQuerySchema }), controller.list);
  router.post('/', validate({ body: createTaskSchema }), controller.create);
  router.get('/:id', validate({ params: idParamsSchema }), controller.get);
  router.patch(
    '/:id',
    validate({ params: idParamsSchema, body: updateTaskSchema }),
    controller.update,
  );
  router.post('/:id/complete', validate({ params: idParamsSchema }), controller.complete);
  router.post('/:id/reopen', validate({ params: idParamsSchema }), controller.reopen);
  router.delete('/:id', validate({ params: idParamsSchema }), controller.remove);

  router.get(
    '/:id/comments',
    validate({ params: idParamsSchema, query: listCommentsQuerySchema }),
    controller.listComments,
  );
  router.post(
    '/:id/comments',
    validate({ params: idParamsSchema, body: createCommentSchema }),
    controller.createComment,
  );
  router.patch(
    '/:id/comments/:commentId',
    validate({ params: taskCommentParamsSchema, body: updateCommentSchema }),
    controller.updateComment,
  );
  router.delete(
    '/:id/comments/:commentId',
    validate({ params: taskCommentParamsSchema }),
    controller.removeComment,
  );

  router.get(
    '/:id/activities',
    validate({ params: idParamsSchema, query: listActivitiesQuerySchema }),
    controller.listActivities,
  );

  return router;
}
