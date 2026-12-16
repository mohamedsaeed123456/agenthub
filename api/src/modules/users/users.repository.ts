import type { DbClient } from '../../db/client.js';
import type { Prisma } from '../../generated/prisma/client.js';

export class UsersRepository {
  findById(db: DbClient, id: string) {
    return db.user.findUnique({ where: { id } });
  }

  findByEmail(db: DbClient, email: string) {
    return db.user.findUnique({ where: { email } });
  }

  list(db: DbClient, q?: string) {
    const where: Prisma.UserWhereInput = q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' } },
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    return db.user.findMany({
      where,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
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
