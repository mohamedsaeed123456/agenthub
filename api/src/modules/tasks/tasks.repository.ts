import type { DbClient } from '../../db/client.js';
import type { Prisma, TaskPriority } from '../../generated/prisma/client.js';
import { cursorWhere } from '../../shared/cursor.js';

const taskInclude = {
  company: { select: { id: true, name: true } },
  assignee: { select: { id: true, firstName: true, lastName: true, email: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.TaskInclude;

export class TasksRepository {
  findById(db: DbClient, id: string) {
    return db.task.findFirst({
      where: { id, deletedAt: null },
      include: taskInclude,
    });
  }

  list(
    db: DbClient,
    opts: {
      companyIds?: string[];
      companyId?: string;
      status: 'open' | 'done' | 'all';
      assigneeId?: string;
      cursor?: string;
      limit: number;
    },
  ) {
    const extra = cursorWhere(opts.cursor);
    const where: Prisma.TaskWhereInput = {
      deletedAt: null,
      ...(opts.companyId
        ? { companyId: opts.companyId }
        : opts.companyIds
          ? { companyId: { in: opts.companyIds } }
          : {}),
      ...(opts.status === 'open'
        ? { completedAt: null }
        : opts.status === 'done'
          ? { completedAt: { not: null } }
          : {}),
      ...(opts.assigneeId ? { assigneeId: opts.assigneeId } : {}),
      ...(extra as Prisma.TaskWhereInput),
    };

    return db.task.findMany({
      where,
      include: taskInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: opts.limit + 1,
    });
  }

  create(
    db: DbClient,
    data: {
      companyId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      dueDate?: Date | null;
      assigneeId?: string | null;
      createdById: string;
    },
  ) {
    return db.task.create({
      data: {
        companyId: data.companyId,
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.dueDate,
        assigneeId: data.assigneeId,
        createdById: data.createdById,
        activities: {
          create: { actorId: data.createdById, type: 'CREATED' },
        },
      },
      include: taskInclude,
    });
  }

  update(db: DbClient, id: string, data: Prisma.TaskUpdateInput) {
    return db.task.update({
      where: { id },
      data,
      include: taskInclude,
    });
  }

  softDelete(db: DbClient, id: string, actorId: string) {
    return db.$transaction([
      db.task.update({
        where: { id },
        data: { deletedAt: new Date() },
      }),
      db.taskActivity.create({
        data: { taskId: id, actorId, type: 'DELETED' },
      }),
    ]);
  }

  countOpen(db: DbClient, companyIds: string[] | null) {
    return db.task.count({
      where: {
        deletedAt: null,
        completedAt: null,
        ...(companyIds ? { companyId: { in: companyIds } } : {}),
      },
    });
  }

  countDone(db: DbClient, companyIds: string[] | null) {
    return db.task.count({
      where: {
        deletedAt: null,
        completedAt: { not: null },
        ...(companyIds ? { companyId: { in: companyIds } } : {}),
      },
    });
  }
}
