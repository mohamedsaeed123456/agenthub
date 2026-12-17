import {
  addCompanyMemberSchema,
  companyMemberParamsSchema,
  createCompanySchema,
  idParamsSchema,
  listCompaniesQuerySchema,
  updateCompanyMemberSchema,
  updateCompanySchema,
} from '../../contracts/index.js';
import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import type { CompaniesController } from './companies.controller.js';

export function companiesRouter(
  controller: CompaniesController,
  protect: RequestHandler[],
): Router {
  const router = Router();
  router.use(...protect);

  router.get('/', validate({ query: listCompaniesQuerySchema }), controller.list);
  router.post('/', validate({ body: createCompanySchema }), controller.create);
  router.get('/:id', validate({ params: idParamsSchema }), controller.get);
  router.patch(
    '/:id',
    validate({ params: idParamsSchema, body: updateCompanySchema }),
    controller.update,
  );

  router.get('/:id/members', validate({ params: idParamsSchema }), controller.listMembers);
  router.post(
    '/:id/members',
    validate({ params: idParamsSchema, body: addCompanyMemberSchema }),
    controller.addMember,
  );
  router.patch(
    '/:id/members/:userId',
    validate({ params: companyMemberParamsSchema, body: updateCompanyMemberSchema }),
    controller.updateMember,
  );
  router.delete(
    '/:id/members/:userId',
    validate({ params: companyMemberParamsSchema }),
    controller.removeMember,
  );

  return router;
}
