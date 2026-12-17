import type {
  AddCompanyMemberInput,
  CompanyMemberParams,
  CreateCompanyInput,
  IdParams,
  ListCompaniesQuery,
  UpdateCompanyInput,
  UpdateCompanyMemberInput,
} from '../../contracts/index.js';
import type { Request, Response } from 'express';
import { getAuth } from '../../shared/auth-context.js';
import type { CompaniesService } from './companies.service.js';

export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  list = async (_req: Request, res: Response) => {
    const query = (res.locals.query ?? {}) as ListCompaniesQuery;
    res.json({ data: await this.companies.list(getAuth(res), query) });
  };

  get = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.companies.get(getAuth(res), id) });
  };

  create = async (_req: Request, res: Response) => {
    const input = res.locals.body as CreateCompanyInput;
    res.status(201).json({ data: await this.companies.create(getAuth(res), input) });
  };

  update = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const input = res.locals.body as UpdateCompanyInput;
    res.json({ data: await this.companies.update(getAuth(res), id, input) });
  };

  listMembers = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    res.json({ data: await this.companies.listMembers(getAuth(res), id) });
  };

  addMember = async (_req: Request, res: Response) => {
    const { id } = res.locals.params as IdParams;
    const input = res.locals.body as AddCompanyMemberInput;
    res.status(201).json({ data: await this.companies.addMember(getAuth(res), id, input) });
  };

  updateMember = async (_req: Request, res: Response) => {
    const { id, userId } = res.locals.params as CompanyMemberParams;
    const input = res.locals.body as UpdateCompanyMemberInput;
    res.json({ data: await this.companies.updateMember(getAuth(res), id, userId, input) });
  };

  removeMember = async (_req: Request, res: Response) => {
    const { id, userId } = res.locals.params as CompanyMemberParams;
    await this.companies.removeMember(getAuth(res), id, userId);
    res.status(204).end();
  };
}
