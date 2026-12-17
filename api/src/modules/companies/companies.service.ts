import type {
  AddCompanyMemberInput,
  CompanyDto,
  CompanyMemberDto,
  CreateCompanyInput,
  CursorPage,
  ListCompaniesQuery,
  UpdateCompanyInput,
  UpdateCompanyMemberInput,
} from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { CompanyRole } from '../../generated/prisma/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { toCursorPage } from '../../shared/cursor.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js';
import type { UsersRepository } from '../users/users.repository.js';
import { toCompanyDto, toCompanyMemberDto } from './companies.mapper.js';
import type { CompaniesRepository } from './companies.repository.js';

const MANAGE_ROLES: CompanyRole[] = ['OWNER', 'ADMIN'];

export class CompaniesService {
  constructor(
    private readonly db: Db,
    private readonly companies: CompaniesRepository,
    private readonly users: UsersRepository,
  ) {}

  async list(auth: AuthContext, query: ListCompaniesQuery): Promise<CursorPage<CompanyDto>> {
    const rows = await this.companies.listForUser(
      this.db,
      auth.userId,
      auth.platformRole === 'SUPER_ADMIN',
      { cursor: query.cursor, limit: query.limit },
    );
    return toCursorPage(rows, query.limit, (row) =>
      toCompanyDto(row, row.members[0]?.role ?? null),
    );
  }

  /** Unpaginated membership list used by stats / task scoping. */
  async listAllForUser(auth: AuthContext): Promise<CompanyDto[]> {
    const rows = await this.companies.listForUser(
      this.db,
      auth.userId,
      auth.platformRole === 'SUPER_ADMIN',
    );
    return rows.map((row) => toCompanyDto(row, row.members[0]?.role ?? null));
  }

  async get(auth: AuthContext, id: string): Promise<CompanyDto> {
    const company = await this.requireCompanyAccess(auth, id);
    const membership = await this.companies.findMembership(this.db, id, auth.userId);
    return toCompanyDto(company, membership?.role ?? null);
  }

  async create(auth: AuthContext, input: CreateCompanyInput): Promise<CompanyDto> {
    const company = await this.companies.create(this.db, {
      name: input.name,
      description: input.description ?? '',
      website: input.website,
      createdById: auth.userId,
    });
    return toCompanyDto(company, 'OWNER');
  }

  async update(auth: AuthContext, id: string, input: UpdateCompanyInput): Promise<CompanyDto> {
    await this.requireManageAccess(auth, id);
    const company = await this.companies.update(this.db, id, {
      name: input.name,
      description: input.description,
      website: input.website === undefined ? undefined : input.website,
      archivedAt:
        input.archived === undefined ? undefined : input.archived ? new Date() : null,
    });
    const membership = await this.companies.findMembership(this.db, id, auth.userId);
    return toCompanyDto(company, membership?.role ?? null);
  }

  async listMembers(auth: AuthContext, id: string): Promise<CompanyMemberDto[]> {
    await this.requireCompanyAccess(auth, id);
    const members = await this.companies.listMembers(this.db, id);
    return members.map(toCompanyMemberDto);
  }

  async addMember(
    auth: AuthContext,
    id: string,
    input: AddCompanyMemberInput,
  ): Promise<CompanyMemberDto> {
    await this.requireManageAccess(auth, id);
    const user = await this.users.findById(this.db, input.userId);
    if (!user || !user.isActive) throw new NotFoundError('User');

    const existing = await this.companies.findMembership(this.db, id, input.userId);
    if (existing) throw new ConflictError('User is already a member');

    const member = await this.companies.addMember(this.db, id, input.userId, input.role);
    return toCompanyMemberDto(member);
  }

  async updateMember(
    auth: AuthContext,
    id: string,
    userId: string,
    input: UpdateCompanyMemberInput,
  ): Promise<CompanyMemberDto> {
    await this.requireManageAccess(auth, id);
    const membership = await this.companies.findMembership(this.db, id, userId);
    if (!membership) throw new NotFoundError('Member');

    if (membership.role === 'OWNER' && input.role !== 'OWNER') {
      const owners = await this.companies.countOwners(this.db, id);
      if (owners <= 1) throw new ForbiddenError('Company must keep at least one owner');
    }

    const member = await this.companies.updateMember(this.db, id, userId, input.role);
    return toCompanyMemberDto(member);
  }

  async removeMember(auth: AuthContext, id: string, userId: string): Promise<void> {
    await this.requireManageAccess(auth, id);
    const membership = await this.companies.findMembership(this.db, id, userId);
    if (!membership) throw new NotFoundError('Member');

    if (membership.role === 'OWNER') {
      const owners = await this.companies.countOwners(this.db, id);
      if (owners <= 1) throw new ForbiddenError('Company must keep at least one owner');
    }

    await this.companies.removeMember(this.db, id, userId);
  }

  async requireCompanyAccess(auth: AuthContext, companyId: string) {
    const company = await this.companies.findById(this.db, companyId);
    if (!company) throw new NotFoundError('Company');

    if (auth.platformRole === 'SUPER_ADMIN') return company;

    const membership = await this.companies.findMembership(this.db, companyId, auth.userId);
    if (!membership) throw new ForbiddenError('You are not a member of this company');
    return company;
  }

  async requireManageAccess(auth: AuthContext, companyId: string) {
    const company = await this.requireCompanyAccess(auth, companyId);
    if (auth.platformRole === 'SUPER_ADMIN') return company;

    const membership = await this.companies.findMembership(this.db, companyId, auth.userId);
    if (!membership || !MANAGE_ROLES.includes(membership.role)) {
      throw new ForbiddenError('Company admin access required');
    }
    return company;
  }
}
