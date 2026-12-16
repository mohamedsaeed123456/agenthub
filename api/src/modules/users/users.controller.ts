import type { IdParams, ListUsersQuery, UpdateUserInput } from '../../contracts/index.js';
import type { Request, Response } from 'express';
import { getAuth } from '../../shared/auth-context.js';
import type { UsersService } from './users.service.js';

export class UsersController {
  constructor(private readonly users: UsersService) {}

  list = async (_req: Request, res: Response) => {
    const query = (res.locals.query ?? {}) as ListUsersQuery;
    res.json({ data: await this.users.list(getAuth(res), query) });
  };

  get = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.users.get(getAuth(res), id) });
  };

  update = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const input = res.locals.body as UpdateUserInput;
    res.json({ data: await this.users.update(getAuth(res), id, input) });
  };
}
