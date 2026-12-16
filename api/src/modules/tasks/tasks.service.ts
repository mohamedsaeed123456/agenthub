import type {
  CreateTaskInput,
  DashboardStatsDto,
  ListTasksQuery,
  TaskDto,
  UpdateTaskInput,
} from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { ForbiddenError, NotFoundError } from '../../shared/errors.js';
import type { CompaniesRepository } from '../companies/companies.repository.js';
import type { CompaniesService } from '../companies/companies.service.js';
import type { UsersRepository } from '../users/users.repository.js';
import { toTaskDto } from './tasks.mapper.js';
import type { TasksRepository } from './tasks.repository.js';

export class TasksService {
  constructor(
    private readonly db: Db,
    private readonly tasks: TasksRepository,
    private readonly companies: CompaniesService,
    private readonly companiesRepo: CompaniesRepository,
    private readonly users: UsersRepository,
  ) {}

  async list(auth: AuthContext, query: ListTasksQuery): Promise<TaskDto[]> {
    if (query.companyId) {
      await this.companies.requireCompanyAccess(auth, query.companyId);
    }

    const companyIds =
      query.companyId || auth.platformRole === 'SUPER_ADMIN'
        ? undefined
        : (
            await this.companiesRepo.listForUser(this.db, auth.userId, false)
          ).map((c) => c.id);

    if (companyIds && companyIds.length === 0) return [];

    const rows = await this.tasks.list(this.db, {
      companyId: query.companyId,
      companyIds,
      status: query.status ?? 'open',
      assigneeId: query.assigneeId,
    });
    return rows.map(toTaskDto);
  }

  async get(auth: AuthContext, id: string): Promise<TaskDto> {
    const task = await this.tasks.findById(this.db, id);
    if (!task) throw new NotFoundError('Task');
    await this.companies.requireCompanyAccess(auth, task.companyId);
    return toTaskDto(task);
  }

  async create(auth: AuthContext, input: CreateTaskInput): Promise<TaskDto> {
    await this.companies.requireCompanyAccess(auth, input.companyId);
    if (input.assigneeId) await this.assertAssignee(input.companyId, input.assigneeId);

    const task = await this.tasks.create(this.db, {
      companyId: input.companyId,
      title: input.title,
      description: input.description ?? '',
      priority: input.priority,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      assigneeId: input.assigneeId ?? null,
      createdById: auth.userId,
    });
    return toTaskDto(task);
  }

  async update(auth: AuthContext, id: string, input: UpdateTaskInput): Promise<TaskDto> {
    const existing = await this.tasks.findById(this.db, id);
    if (!existing) throw new NotFoundError('Task');
    await this.companies.requireCompanyAccess(auth, existing.companyId);

    if (input.assigneeId) {
      await this.assertAssignee(existing.companyId, input.assigneeId);
    }

    const task = await this.tasks.update(this.db, id, {
      title: input.title,
      description: input.description,
      priority: input.priority,
      dueDate: input.dueDate === undefined ? undefined : input.dueDate ? new Date(input.dueDate) : null,
      assignee:
        input.assigneeId === undefined
          ? undefined
          : input.assigneeId
            ? { connect: { id: input.assigneeId } }
            : { disconnect: true },
      activities: {
        create: {
          actorId: auth.userId,
          type: 'UPDATED',
          changes: input as object,
        },
      },
    });
    return toTaskDto(task);
  }

  async complete(auth: AuthContext, id: string): Promise<TaskDto> {
    const existing = await this.tasks.findById(this.db, id);
    if (!existing) throw new NotFoundError('Task');
    await this.companies.requireCompanyAccess(auth, existing.companyId);
    if (existing.completedAt) return toTaskDto(existing);

    const task = await this.tasks.update(this.db, id, {
      completedAt: new Date(),
      completedBy: { connect: { id: auth.userId } },
      activities: { create: { actorId: auth.userId, type: 'COMPLETED' } },
    });
    return toTaskDto(task);
  }

  async reopen(auth: AuthContext, id: string): Promise<TaskDto> {
    const existing = await this.tasks.findById(this.db, id);
    if (!existing) throw new NotFoundError('Task');
    await this.companies.requireCompanyAccess(auth, existing.companyId);
    if (!existing.completedAt) return toTaskDto(existing);

    const task = await this.tasks.update(this.db, id, {
      completedAt: null,
      completedBy: { disconnect: true },
      activities: { create: { actorId: auth.userId, type: 'REOPENED' } },
    });
    return toTaskDto(task);
  }

  async remove(auth: AuthContext, id: string): Promise<void> {
    const existing = await this.tasks.findById(this.db, id);
    if (!existing) throw new NotFoundError('Task');
    await this.companies.requireManageAccess(auth, existing.companyId);
    await this.tasks.softDelete(this.db, id, auth.userId);
  }

  async stats(auth: AuthContext): Promise<DashboardStatsDto> {
    const isAdmin = auth.platformRole === 'SUPER_ADMIN';
    const companies = await this.companiesRepo.listForUser(this.db, auth.userId, isAdmin);
    const companyIds = isAdmin ? null : companies.map((c) => c.id);

    const [companyCount, openTasks, doneTasks, users] = await Promise.all([
      this.companiesRepo.countForUser(this.db, auth.userId, isAdmin),
      companyIds && companyIds.length === 0
        ? Promise.resolve(0)
        : this.tasks.countOpen(this.db, companyIds),
      companyIds && companyIds.length === 0
        ? Promise.resolve(0)
        : this.tasks.countDone(this.db, companyIds),
      isAdmin ? this.users.count(this.db) : Promise.resolve(null),
    ]);

    return {
      companies: companyCount,
      openTasks,
      doneTasks,
      users,
    };
  }

  private async assertAssignee(companyId: string, userId: string) {
    const membership = await this.companiesRepo.findMembership(this.db, companyId, userId);
    if (!membership) throw new ForbiddenError('Assignee must be a company member');
    const user = await this.users.findById(this.db, userId);
    if (!user?.isActive) throw new NotFoundError('User');
  }
}
