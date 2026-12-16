import type { DbClient } from '../../db/client.js';

export class AuthRepository {
  createSession(
    db: DbClient,
    data: { userId: string; userAgent: string | null; ip: string | null; expiresAt: Date },
  ) {
    return db.session.create({ data });
  }

  findSessionWithUser(db: DbClient, sessionId: string) {
    return db.session.findUnique({ where: { id: sessionId }, include: { user: true } });
  }

  /** Sessions that can still be used: not revoked and holding a live refresh token. */
  listActiveSessions(db: DbClient, userId: string, now: Date) {
    return db.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
        refreshTokens: { some: { usedAt: null, expiresAt: { gt: now } } },
      },
      orderBy: { lastUsedAt: 'desc' },
    });
  }

  touchSession(db: DbClient, sessionId: string, now: Date) {
    return db.session.update({ where: { id: sessionId }, data: { lastUsedAt: now } });
  }

  /** Scoped to the user, so nobody can revoke another person's session. */
  async revokeSession(db: DbClient, sessionId: string, userId: string) {
    const { count } = await db.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count > 0;
  }

  revokeUserSessions(db: DbClient, userId: string, exceptSessionId?: string) {
    return db.session.updateMany({
      where: { userId, revokedAt: null, ...(exceptSessionId && { id: { not: exceptSessionId } }) },
      data: { revokedAt: new Date() },
    });
  }

  createRefreshToken(
    db: DbClient,
    data: { sessionId: string; tokenHash: string; expiresAt: Date },
  ) {
    return db.refreshToken.create({ data });
  }

  findRefreshToken(db: DbClient, tokenHash: string) {
    return db.refreshToken.findUnique({
      where: { tokenHash },
      include: { session: { include: { user: true } } },
    });
  }

  /** Atomic: only one concurrent caller can mark a token used. */
  async claimRefreshToken(db: DbClient, id: string, now: Date) {
    const { count } = await db.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: now },
    });
    return count === 1;
  }
}
