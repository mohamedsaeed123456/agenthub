import type {
  CreateCommentInput,
  CreateTaskInput,
  IdParams,
  ListActivitiesQuery,
  ListCommentsQuery,
  ListTasksQuery,
  TaskCommentParams,
  UpdateCommentInput,
  UpdateTaskInput,
} from '../../contracts/index.js';
import type { Request, Response } from 'express';
import { getAuth } from '../../shared/auth-context.js';
import type { TasksService } from './tasks.service.js';

export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  list = async (_req: Request, res: Response) => {
    const query = (res.locals.query ?? {}) as ListTasksQuery;
    res.json({ data: await this.tasks.list(getAuth(res), query) });
  };

  get = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.tasks.get(getAuth(res), id) });
  };

  create = async (_req: Request, res: Response) => {
    const input = res.locals.body as CreateTaskInput;
    res.status(201).json({ data: await this.tasks.create(getAuth(res), input) });
  };

  update = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const input = res.locals.body as UpdateTaskInput;
    res.json({ data: await this.tasks.update(getAuth(res), id, input) });
  };

  complete = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.tasks.complete(getAuth(res), id) });
  };

  reopen = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.tasks.reopen(getAuth(res), id) });
  };

  remove = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    await this.tasks.remove(getAuth(res), id);
    res.status(204).end();
  };

  stats = async (_req: Request, res: Response) => {
    res.json({ data: await this.tasks.stats(getAuth(res)) });
  };

  listComments = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const query = (res.locals.query ?? {}) as ListCommentsQuery;
    res.json({ data: await this.tasks.listComments(getAuth(res), id, query) });
  };

  createComment = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const input = res.locals.body as CreateCommentInput;
    res.status(201).json({ data: await this.tasks.createComment(getAuth(res), id, input) });
  };

  updateComment = async (_req: Request, res: Response) => {
    const { id, commentId } = res.locals.params as TaskCommentParams;
    const input = res.locals.body as UpdateCommentInput;
    res.json({ data: await this.tasks.updateComment(getAuth(res), id, commentId, input) });
  };

  removeComment = async (_req: Request, res: Response) => {
    const { id, commentId } = res.locals.params as TaskCommentParams;
    await this.tasks.removeComment(getAuth(res), id, commentId);
    res.status(204).end();
  };

  listActivities = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const query = (res.locals.query ?? {}) as ListActivitiesQuery;
    res.json({ data: await this.tasks.listActivities(getAuth(res), id, query) });
  };
}
