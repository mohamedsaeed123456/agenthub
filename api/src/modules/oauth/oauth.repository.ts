import type { Db, DbClient } from '../../db/client.js';

export class OAuthRepository {
  createPending(
    db: DbClient,
    data: {
      id: string;
      clientId: string;
      redirectUri: string;
      codeChallenge: string;
      scopes: string[];
      state: string | null;
      resource: string | null;
      expiresAt: Date;
    },
  ) {
    return db.oAuthPendingRequest.create({ data });
  }

  findPending(db: Db, id: string) {
    return db.oAuthPendingRequest.findUnique({ where: { id } });
  }

  deletePending(db: DbClient, id: string) {
    return db.oAuthPendingRequest.delete({ where: { id } }).catch(() => null);
  }

  createAuthCode(
    db: DbClient,
    data: {
      codeHash: string;
      clientId: string;
      userId: string;
      redirectUri: string;
      codeChallenge: string;
      scopes: string[];
      resource: string | null;
      expiresAt: Date;
    },
  ) {
    return db.oAuthAuthorizationCode.create({ data });
  }

  findAuthCode(db: Db, codeHash: string) {
    return db.oAuthAuthorizationCode.findUnique({ where: { codeHash } });
  }

  markAuthCodeUsed(db: DbClient, codeHash: string) {
    return db.oAuthAuthorizationCode.update({
      where: { codeHash },
      data: { usedAt: new Date() },
    });
  }

  createAccessToken(
    db: DbClient,
    data: {
      tokenHash: string;
      clientId: string;
      userId: string;
      scopes: string[];
      resource: string | null;
      expiresAt: Date;
    },
  ) {
    return db.oAuthAccessToken.create({ data });
  }

  findAccessByHash(db: Db, tokenHash: string) {
    return db.oAuthAccessToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  revokeAccess(db: DbClient, id: string) {
    return db.oAuthAccessToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  createRefreshToken(
    db: DbClient,
    data: {
      tokenHash: string;
      accessTokenId: string;
      clientId: string;
      userId: string;
      scopes: string[];
      resource: string | null;
      expiresAt: Date;
    },
  ) {
    return db.oAuthRefreshToken.create({ data });
  }

  findRefreshByHash(db: Db, tokenHash: string) {
    return db.oAuthRefreshToken.findUnique({
      where: { tokenHash },
      include: { accessToken: true, user: true },
    });
  }

  revokeRefresh(db: DbClient, id: string) {
    return db.oAuthRefreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  listActiveConnections(db: Db, userId: string) {
    return db.oAuthClientGrant.findMany({
      where: { userId, revokedAt: null },
      orderBy: { approvedAt: 'desc' },
    });
  }

  upsertGrant(
    db: DbClient,
    data: { userId: string; clientId: string; scopes: string[] },
  ) {
    const now = new Date();
    return db.oAuthClientGrant.upsert({
      where: { userId_clientId: { userId: data.userId, clientId: data.clientId } },
      create: {
        userId: data.userId,
        clientId: data.clientId,
        scopes: data.scopes,
        approvedAt: now,
        revokedAt: null,
      },
      update: {
        scopes: data.scopes,
        approvedAt: now,
        revokedAt: null,
      },
    });
  }

  findGrant(db: Db, userId: string, clientId: string) {
    return db.oAuthClientGrant.findUnique({
      where: { userId_clientId: { userId, clientId } },
    });
  }

  /** Kill every credential for this user+client and mark the grant revoked. */
  revokeUserClient(db: Db, userId: string, clientId: string) {
    const now = new Date();
    return db.$transaction([
      db.oAuthClientGrant.upsert({
        where: { userId_clientId: { userId, clientId } },
        create: {
          userId,
          clientId,
          scopes: [],
          approvedAt: now,
          revokedAt: now,
        },
        update: { revokedAt: now },
      }),
      db.oAuthRefreshToken.updateMany({
        where: { userId, clientId, revokedAt: null },
        data: { revokedAt: now },
      }),
      db.oAuthAccessToken.updateMany({
        where: { userId, clientId, revokedAt: null },
        data: { revokedAt: now },
      }),
      db.oAuthAuthorizationCode.updateMany({
        where: { userId, clientId, usedAt: null },
        data: { usedAt: now },
      }),
      db.oAuthPendingRequest.deleteMany({ where: { clientId } }),
    ]);
  }

  findClient(db: Db, clientId: string) {
    return db.oAuthClient.findUnique({ where: { clientId } });
  }

  listInvocations(db: Db, userId: string, limit: number) {
    return db.mcpInvocation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
