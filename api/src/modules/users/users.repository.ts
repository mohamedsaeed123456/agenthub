import type { DbClient } from '../../db/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { cursorWhere } from '../../shared/cursor.js';

export class UsersRepository {
  findById(db: DbClient, id: string) {
    return db.user.findUnique({ where: { id } });
  }

  findByEmail(db: DbClient, email: string) {
    return db.user.findUnique({ where: { email } });
  }

  list(db: DbClient, opts: { q?: string; cursor?: string; limit: number }) {
    const extra = cursorWhere(opts.cursor);
    const search: Prisma.UserWhereInput = opts.q
      ? {
          OR: [
            { email: { contains: opts.q, mode: 'insensitive' } },
            { firstName: { contains: opts.q, mode: 'insensitive' } },
            { lastName: { contains: opts.q, mode: 'insensitive' } },
          ],
        }
      : {};

    return db.user.findMany({
      where: { ...search, ...(extra as Prisma.UserWhereInput) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: opts.limit + 1,
    });
  }

  create(db: DbClient, data: Prisma.UserCreateInput) {
    return db.user.create({ data });
  }

  update(db: DbClient, id: string, data: Prisma.UserUpdateInput) {
    return db.user.update({ where: { id }, data });
  }

  count(db: DbClient) {
    return db.user.count();
  }
}
