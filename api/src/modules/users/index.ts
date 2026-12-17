import type { RequestHandler } from 'express';
import type { Db } from '../../db/client.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { usersRouter } from './users.routes.js';
import { UsersService } from './users.service.js';

export { UsersRepository } from './users.repository.js';
export { UsersService } from './users.service.js';
export { toUserDto } from './users.mapper.js';

export function createUsersModule(db: Db, protect: RequestHandler[]) {
  const repository = new UsersRepository();
  const service = new UsersService(db, repository);
  const controller = new UsersController(service);
  return { router: usersRouter(controller, protect), service, repository };
}
