import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { InvalidTokenError } from '@modelcontextprotocol/sdk/server/auth/errors.js';
import type {
  AuthorizationParams,
  OAuthServerProvider,
} from '@modelcontextprotocol/sdk/server/auth/provider.js';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';
import type {
  OAuthClientInformationFull,
  OAuthTokenRevocationRequest,
  OAuthTokens,
} from '@modelcontextprotocol/sdk/shared/auth.js';
import type { Env } from '../../config/env.js';
import type { Db } from '../../db/client.js';
import { ACCESS_COOKIE } from '../auth/auth.constants.js';
import type { AuthService } from '../auth/auth.service.js';
import { hashToken, randomToken } from '../../shared/token-hash.js';
import { OAuthClientsStore } from './oauth.clients-store.js';
import { OAuthRepository } from './oauth.repository.js';
import { resolveMcpScopes } from './oauth.scopes.js';

const PENDING_TTL_MS = 10 * 60 * 1000;
const AUTH_CODE_TTL_MS = 5 * 60 * 1000;
const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export class MeridianOAuthProvider implements OAuthServerProvider {
  readonly clientsStore: OAuthClientsStore;

  constructor(
    private readonly db: Db,
    private readonly env: Env,
    private readonly auth: AuthService,
    private readonly repo: OAuthRepository,
  ) {
    this.clientsStore = new OAuthClientsStore(db);
  }

  /**
   * Always send the user to Meridian UI for login (if needed) + consent.
   * Never auto-approve — the user must click Allow in the app.
   */
  async authorize(
    client: OAuthClientInformationFull,
    params: AuthorizationParams,
    res: Response,
  ): Promise<void> {
    const requestId = randomUUID();
    const scopes = resolveMcpScopes(params.scopes);

    await this.repo.createPending(this.db, {
      id: requestId,
      clientId: client.client_id,
      redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge,
      scopes,
      state: params.state ?? null,
      resource: params.resource?.href ?? null,
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
    });

    const consentPath = `/oauth/consent?rid=${encodeURIComponent(requestId)}`;
    const req = res.req;
    const cookie: unknown = req.cookies?.[ACCESS_COOKIE];
    const session =
      typeof cookie === 'string' ? await this.auth.authenticate(cookie) : null;

    if (!session) {
      const login = new URL('/login', this.env.APP_ORIGIN);
      login.searchParams.set('redirect', consentPath);
      res.redirect(login.href);
      return;
    }

    res.redirect(new URL(consentPath, this.env.APP_ORIGIN).href);
  }

  async challengeForAuthorizationCode(
    client: OAuthClientInformationFull,
    authorizationCode: string,
  ): Promise<string> {
    const row = await this.repo.findAuthCode(this.db, hashToken(authorizationCode));
    if (!row || row.clientId !== client.client_id || row.usedAt || row.expiresAt <= new Date()) {
      throw new Error('Invalid authorization code');
    }
    return row.codeChallenge;
  }

  async exchangeAuthorizationCode(
    client: OAuthClientInformationFull,
    authorizationCode: string,
    _codeVerifier?: string,
    redirectUri?: string,
    _resource?: URL,
  ): Promise<OAuthTokens> {
    const codeHash = hashToken(authorizationCode);
    const row = await this.repo.findAuthCode(this.db, codeHash);
    if (!row || row.usedAt || row.expiresAt <= new Date()) {
      throw new Error('Invalid authorization code');
    }
    if (row.clientId !== client.client_id) {
      throw new Error('Authorization code was not issued to this client');
    }
    if (redirectUri && redirectUri !== row.redirectUri) {
      throw new Error('redirect_uri mismatch');
    }

    await this.repo.markAuthCodeUsed(this.db, codeHash);

    const grant = await this.repo.findGrant(this.db, row.userId, row.clientId);
    if (grant?.revokedAt) {
      throw new Error('Access was revoked by the user');
    }

    return this.issueTokens({
      clientId: row.clientId,
      userId: row.userId,
      scopes: row.scopes,
      resource: row.resource,
    });
  }

  async exchangeRefreshToken(
    client: OAuthClientInformationFull,
    refreshToken: string,
    scopes?: string[],
    _resource?: URL,
  ): Promise<OAuthTokens> {
    const row = await this.repo.findRefreshByHash(this.db, hashToken(refreshToken));
    if (
      !row ||
      row.revokedAt ||
      row.expiresAt <= new Date() ||
      row.clientId !== client.client_id ||
      !row.user.isActive
    ) {
      throw new Error('Invalid refresh token');
    }

    const grant = await this.repo.findGrant(this.db, row.userId, row.clientId);
    if (grant?.revokedAt) {
      await this.repo.revokeRefresh(this.db, row.id);
      await this.repo.revokeAccess(this.db, row.accessTokenId);
      throw new Error('Access was revoked by the user');
    }

    await this.repo.revokeRefresh(this.db, row.id);
    await this.repo.revokeAccess(this.db, row.accessTokenId);

    const nextScopes = scopes?.length ? resolveMcpScopes(scopes) : row.scopes;
    return this.issueTokens({
      clientId: row.clientId,
      userId: row.userId,
      scopes: nextScopes,
      resource: row.resource,
    });
  }

  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const row = await this.repo.findAccessByHash(this.db, hashToken(token));
    if (!row || row.revokedAt || row.expiresAt <= new Date() || !row.user.isActive) {
      throw new InvalidTokenError('Invalid or expired token');
    }

    const grant = await this.repo.findGrant(this.db, row.userId, row.clientId);
    if (grant?.revokedAt) {
      throw new InvalidTokenError('Access was revoked by the user');
    }

    return {
      token,
      clientId: row.clientId,
      scopes: row.scopes,
      expiresAt: Math.floor(row.expiresAt.getTime() / 1000),
      resource: row.resource ? new URL(row.resource) : undefined,
      extra: {
        userId: row.userId,
        platformRole: row.user.platformRole,
        accessTokenId: row.id,
      },
    };
  }

  async revokeToken(
    client: OAuthClientInformationFull,
    request: OAuthTokenRevocationRequest,
  ): Promise<void> {
    const hash = hashToken(request.token);
    const access = await this.repo.findAccessByHash(this.db, hash);
    if (access && access.clientId === client.client_id) {
      await this.repo.revokeAccess(this.db, access.id);
      return;
    }
    const refresh = await this.repo.findRefreshByHash(this.db, hash);
    if (refresh && refresh.clientId === client.client_id) {
      await this.repo.revokeRefresh(this.db, refresh.id);
      await this.repo.revokeAccess(this.db, refresh.accessTokenId);
    }
  }

  /** Called after the user clicks Allow on the consent page. */
  async completeConsent(userId: string, requestId: string, approve: boolean) {
    const pending = await this.repo.findPending(this.db, requestId);
    if (!pending || pending.expiresAt <= new Date()) {
      return null;
    }

    await this.repo.deletePending(this.db, requestId);

    const redirect = new URL(pending.redirectUri);
    if (!approve) {
      redirect.searchParams.set('error', 'access_denied');
      redirect.searchParams.set('error_description', 'The user denied the request');
      if (pending.state) redirect.searchParams.set('state', pending.state);
      return redirect.href;
    }

    const code = randomToken(32);
    await this.repo.createAuthCode(this.db, {
      codeHash: hashToken(code),
      clientId: pending.clientId,
      userId,
      redirectUri: pending.redirectUri,
      codeChallenge: pending.codeChallenge,
      scopes: pending.scopes,
      resource: pending.resource,
      expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
    });

    // Clear any prior Disconnect so this client may receive tokens again.
    await this.repo.upsertGrant(this.db, {
      userId,
      clientId: pending.clientId,
      scopes: pending.scopes,
    });

    redirect.searchParams.set('code', code);
    if (pending.state) redirect.searchParams.set('state', pending.state);
    return redirect.href;
  }

  private async issueTokens(input: {
    clientId: string;
    userId: string;
    scopes: string[];
    resource: string | null;
  }): Promise<OAuthTokens> {
    const accessToken = randomToken(32);
    const refreshToken = randomToken(32);
    const accessExpires = new Date(Date.now() + ACCESS_TTL_SECONDS * 1000);

    const access = await this.repo.createAccessToken(this.db, {
      tokenHash: hashToken(accessToken),
      clientId: input.clientId,
      userId: input.userId,
      scopes: input.scopes,
      resource: input.resource,
      expiresAt: accessExpires,
    });

    await this.repo.createRefreshToken(this.db, {
      tokenHash: hashToken(refreshToken),
      accessTokenId: access.id,
      clientId: input.clientId,
      userId: input.userId,
      scopes: input.scopes,
      resource: input.resource,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    return {
      access_token: accessToken,
      token_type: 'bearer',
      expires_in: ACCESS_TTL_SECONDS,
      refresh_token: refreshToken,
      scope: input.scopes.join(' '),
    };
  }
}
