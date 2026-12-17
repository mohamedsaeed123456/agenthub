import type { DbClient } from '../../db/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { cursorWhere } from '../../shared/cursor.js';

const commentInclude = {
  author: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.TaskCommentInclude;

export class CommentsRepository {
  findById(db: DbClient, id: string) {
    return db.taskComment.findFirst({
      where: { id, deletedAt: null },
      include: commentInclude,
    });
  }

  list(db: DbClient, taskId: string, opts: { cursor?: string; limit: number }) {
    const extra = cursorWhere(opts.cursor);
    return db.taskComment.findMany({
      where: {
        taskId,
        deletedAt: null,
        ...(extra as Prisma.TaskCommentWhereInput),
      },
      include: commentInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: opts.limit + 1,
    });
  }

  create(db: DbClient, data: { taskId: string; authorId: string; body: string }) {
    return db.$transaction(async (tx) => {
      const comment = await tx.taskComment.create({
        data: {
          taskId: data.taskId,
          authorId: data.authorId,
          body: data.body,
        },
        include: commentInclude,
      });
      await tx.taskActivity.create({
        data: {
          taskId: data.taskId,
          actorId: data.authorId,
          type: 'COMMENT_ADDED',
          changes: { commentId: comment.id },
        },
      });
      return comment;
    });
  }

  update(db: DbClient, id: string, body: string, actorId: string, taskId: string) {
    return db.$transaction(async (tx) => {
      const comment = await tx.taskComment.update({
        where: { id },
        data: { body },
        include: commentInclude,
      });
      await tx.taskActivity.create({
        data: {
          taskId,
          actorId,
          type: 'COMMENT_EDITED',
          changes: { commentId: id },
        },
      });
      return comment;
    });
  }

  softDelete(db: DbClient, id: string, actorId: string, taskId: string) {
    return db.$transaction([
      db.taskComment.update({
        where: { id },
        data: { deletedAt: new Date() },
      }),
      db.taskActivity.create({
        data: {
          taskId,
          actorId,
          type: 'COMMENT_DELETED',
          changes: { commentId: id },
        },
      }),
    ]);
  }
}
