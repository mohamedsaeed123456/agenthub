import type { RequestHandler } from 'express';
import type { Db } from '../../db/client.js';
import type { CompaniesRepository, CompaniesService } from '../companies/index.js';
import type { UsersRepository } from '../users/users.repository.js';
import { TasksController } from './tasks.controller.js';
import { TasksRepository } from './tasks.repository.js';
import { tasksRouter } from './tasks.routes.js';
import { TasksService } from './tasks.service.js';

export { TasksRepository } from './tasks.repository.js';
export { TasksService } from './tasks.service.js';

export function createTasksModule(
  db: Db,
  protect: RequestHandler[],
  companies: CompaniesService,
  companiesRepo: CompaniesRepository,
  users: UsersRepository,
) {
  const repository = new TasksRepository();
  const service = new TasksService(db, repository, companies, companiesRepo, users);
  const controller = new TasksController(service);
  return { router: tasksRouter(controller, protect), service };
}
