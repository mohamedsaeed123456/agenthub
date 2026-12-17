import type { DbClient } from '../../db/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { cursorWhere } from '../../shared/cursor.js';

const activityInclude = {
  actor: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.TaskActivityInclude;

export class ActivitiesRepository {
  list(db: DbClient, taskId: string, opts: { cursor?: string; limit: number }) {
    const extra = cursorWhere(opts.cursor);
    return db.taskActivity.findMany({
      where: {
        taskId,
        ...(extra as Prisma.TaskActivityWhereInput),
      },
      include: activityInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: opts.limit + 1,
    });
  }
}
