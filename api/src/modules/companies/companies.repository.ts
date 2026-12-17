import type { DbClient } from '../../db/client.js';
import type { CompanyRole, Prisma } from '../../generated/prisma/client.js';
import { cursorWhere } from '../../shared/cursor.js';

export class CompaniesRepository {
  findById(db: DbClient, id: string) {
    return db.company.findUnique({
      where: { id },
      include: { _count: { select: { members: true } } },
    });
  }

  findMembership(db: DbClient, companyId: string, userId: string) {
    return db.companyMember.findUnique({
      where: { companyId_userId: { companyId, userId } },
    });
  }

  listForUser(
    db: DbClient,
    userId: string,
    isSuperAdmin: boolean,
    opts?: { cursor?: string; limit?: number },
  ) {
    const extra = cursorWhere(opts?.cursor);
    const limit = opts?.limit;
    return db.company.findMany({
      where: {
        ...(isSuperAdmin ? {} : { members: { some: { userId } }, archivedAt: null }),
        ...(extra as Prisma.CompanyWhereInput),
      },
      include: {
        _count: { select: { members: true } },
        members: { where: { userId }, take: 1 },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(limit != null ? { take: limit + 1 } : {}),
    });
  }

  create(
    db: DbClient,
    data: { name: string; description: string; website?: string; createdById: string },
  ) {
    return db.company.create({
      data: {
        name: data.name,
        description: data.description,
        website: data.website,
        createdById: data.createdById,
        members: {
          create: { userId: data.createdById, role: 'OWNER' },
        },
      },
      include: {
        _count: { select: { members: true } },
        members: { where: { userId: data.createdById }, take: 1 },
      },
    });
  }

  update(db: DbClient, id: string, data: Prisma.CompanyUpdateInput) {
    return db.company.update({
      where: { id },
      data,
      include: {
        _count: { select: { members: true } },
      },
    });
  }

  listMembers(db: DbClient, companyId: string) {
    return db.companyMember.findMany({
      where: { companyId },
      include: { user: true },
      orderBy: { joinedAt: 'asc' },
    });
  }

  addMember(db: DbClient, companyId: string, userId: string, role: CompanyRole) {
    return db.companyMember.create({
      data: { companyId, userId, role },
      include: { user: true },
    });
  }

  updateMember(db: DbClient, companyId: string, userId: string, role: CompanyRole) {
    return db.companyMember.update({
      where: { companyId_userId: { companyId, userId } },
      data: { role },
      include: { user: true },
    });
  }

  removeMember(db: DbClient, companyId: string, userId: string) {
    return db.companyMember.delete({
      where: { companyId_userId: { companyId, userId } },
    });
  }

  countOwners(db: DbClient, companyId: string) {
    return db.companyMember.count({ where: { companyId, role: 'OWNER' } });
  }

  countForUser(db: DbClient, userId: string, isSuperAdmin: boolean) {
    return db.company.count({
      where: isSuperAdmin
        ? { archivedAt: null }
        : { members: { some: { userId } }, archivedAt: null },
    });
  }
}
