import type { RequestHandler } from 'express';
import type { Db } from '../../db/client.js';
import type { UsersRepository } from '../users/users.repository.js';
import { CompaniesController } from './companies.controller.js';
import { CompaniesRepository } from './companies.repository.js';
import { companiesRouter } from './companies.routes.js';
import { CompaniesService } from './companies.service.js';

export { CompaniesRepository } from './companies.repository.js';
export { CompaniesService } from './companies.service.js';

export function createCompaniesModule(
  db: Db,
  protect: RequestHandler[],
  users: UsersRepository,
) {
  const repository = new CompaniesRepository();
  const service = new CompaniesService(db, repository, users);
  const controller = new CompaniesController(service);
  return { router: companiesRouter(controller, protect), service, repository };
}
