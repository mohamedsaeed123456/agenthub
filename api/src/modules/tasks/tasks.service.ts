import type {
  CreateCommentInput,
  CreateTaskInput,
  CursorPage,
  DashboardStatsDto,
  ListActivitiesQuery,
  ListCommentsQuery,
  ListTasksQuery,
  TaskActivityDto,
  TaskCommentDto,
  TaskDto,
  UpdateCommentInput,
  UpdateTaskInput,
} from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { toCursorPage } from '../../shared/cursor.js';
import { ForbiddenError, NotFoundError } from '../../shared/errors.js';
import type { CompaniesRepository } from '../companies/companies.repository.js';
import type { CompaniesService } from '../companies/companies.service.js';
import type { UsersRepository } from '../users/users.repository.js';
import { ActivitiesRepository } from './activities.repository.js';
import { toActivityDto, toCommentDto } from './comments.mapper.js';
import { CommentsRepository } from './comments.repository.js';
import { toTaskDto } from './tasks.mapper.js';
import type { TasksRepository } from './tasks.repository.js';

export class TasksService {
  private readonly commentsRepo = new CommentsRepository();
  private readonly activitiesRepo = new ActivitiesRepository();

  constructor(
    private readonly db: Db,
    private readonly tasks: TasksRepository,
    private readonly companies: CompaniesService,
    private readonly companiesRepo: CompaniesRepository,
    private readonly users: UsersRepository,
  ) {}

  async list(auth: AuthContext, query: ListTasksQuery): Promise<CursorPage<TaskDto>> {
    if (query.companyId) {
      await this.companies.requireCompanyAccess(auth, query.companyId);
    }

    const companyIds =
      query.companyId || auth.platformRole === 'SUPER_ADMIN'
        ? undefined
        : (
            await this.companiesRepo.listForUser(this.db, auth.userId, false)
          ).map((c) => c.id);

    if (companyIds && companyIds.length === 0) {
      return { items: [], nextCursor: null, hasMore: false };
    }

    const rows = await this.tasks.list(this.db, {
      companyId: query.companyId,
      companyIds,
      status: query.status ?? 'open',
      assigneeId: query.assigneeId,
      cursor: query.cursor,
      limit: query.limit,
    });
    return toCursorPage(rows, query.limit, toTaskDto);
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
          type: input.assigneeId !== undefined ? 'ASSIGNED' : 'UPDATED',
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

  async listComments(
    auth: AuthContext,
    taskId: string,
    query: ListCommentsQuery,
  ): Promise<CursorPage<TaskCommentDto>> {
    await this.requireTaskAccess(auth, taskId);
    const rows = await this.commentsRepo.list(this.db, taskId, {
      cursor: query.cursor,
      limit: query.limit,
    });
    return toCursorPage(rows, query.limit, toCommentDto);
  }

  async createComment(
    auth: AuthContext,
    taskId: string,
    input: CreateCommentInput,
  ): Promise<TaskCommentDto> {
    await this.requireTaskAccess(auth, taskId);
    const comment = await this.commentsRepo.create(this.db, {
      taskId,
      authorId: auth.userId,
      body: input.body,
    });
    return toCommentDto(comment);
  }

  async updateComment(
    auth: AuthContext,
    taskId: string,
    commentId: string,
    input: UpdateCommentInput,
  ): Promise<TaskCommentDto> {
    const task = await this.requireTaskAccess(auth, taskId);
    const existing = await this.commentsRepo.findById(this.db, commentId);
    if (!existing || existing.taskId !== taskId) throw new NotFoundError('Comment');
    await this.assertCommentWrite(auth, task.companyId, existing.authorId);

    const comment = await this.commentsRepo.update(
      this.db,
      commentId,
      input.body,
      auth.userId,
      taskId,
    );
    return toCommentDto(comment);
  }

  async removeComment(auth: AuthContext, taskId: string, commentId: string): Promise<void> {
    const task = await this.requireTaskAccess(auth, taskId);
    const existing = await this.commentsRepo.findById(this.db, commentId);
    if (!existing || existing.taskId !== taskId) throw new NotFoundError('Comment');
    await this.assertCommentWrite(auth, task.companyId, existing.authorId);
    await this.commentsRepo.softDelete(this.db, commentId, auth.userId, taskId);
  }

  async listActivities(
    auth: AuthContext,
    taskId: string,
    query: ListActivitiesQuery,
  ): Promise<CursorPage<TaskActivityDto>> {
    await this.requireTaskAccess(auth, taskId);
    const rows = await this.activitiesRepo.list(this.db, taskId, {
      cursor: query.cursor,
      limit: query.limit,
    });
    return toCursorPage(rows, query.limit, toActivityDto);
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

  private async requireTaskAccess(auth: AuthContext, taskId: string) {
    const task = await this.tasks.findById(this.db, taskId);
    if (!task) throw new NotFoundError('Task');
    await this.companies.requireCompanyAccess(auth, task.companyId);
    return task;
  }

  private async assertCommentWrite(auth: AuthContext, companyId: string, authorId: string) {
    if (auth.userId === authorId || auth.platformRole === 'SUPER_ADMIN') return;
    await this.companies.requireManageAccess(auth, companyId);
  }

  private async assertAssignee(companyId: string, userId: string) {
    const membership = await this.companiesRepo.findMembership(this.db, companyId, userId);
    if (!membership) throw new ForbiddenError('Assignee must be a company member');
    const user = await this.users.findById(this.db, userId);
    if (!user?.isActive) throw new NotFoundError('User');
  }
}
