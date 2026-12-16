import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  SessionDto,
  UpdateProfileInput,
  UserDto,
} from '../../contracts/index.js';
import type { Db, DbClient } from '../../db/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors.js';
import { hashPassword, verifyPassword } from '../../shared/password.js';
import { toUserDto, type UsersRepository } from '../users/index.js';
import { REFRESH_TTL_MS, REUSE_GRACE_MS, SESSION_TTL_MS } from './auth.constants.js';
import type { AuthRepository } from './auth.repository.js';
import type { IssuedTokens } from './cookies.js';
import type { TokenService } from './tokens.js';

export interface ClientInfo {
  userAgent: string | null;
  ip: string | null;
}

const invalidCredentials = () =>
  new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
const invalidSession = () => new UnauthorizedError('Your session has ended. Sign in again.');

export class AuthService {
  // Verified when the email is unknown, so both cases take about the same time.
  private readonly dummyHash = hashPassword('timing-equaliser-password');

  constructor(
    private readonly db: Db,
    private readonly users: UsersRepository,
    private readonly repo: AuthRepository,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput, client: ClientInfo) {
    const passwordHash = await hashPassword(input.password);

    return this.db.$transaction(async (tx) => {
      if (await this.users.findByEmail(tx, input.email)) {
        throw new ConflictError('An account with this email already exists');
      }
      const user = await this.users.create(tx, {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        passwordHash,
      });
      return { user: toUserDto(user), tokens: await this.startSession(tx, user.id, client) };
    });
  }

  async login(input: LoginInput, client: ClientInfo) {
    const user = await this.users.findByEmail(this.db, input.email);
    const hash = user?.passwordHash ?? (await this.dummyHash);
    const matches = await verifyPassword(hash, input.password);
    if (!user || !matches || !user.isActive) throw invalidCredentials();

    const tokens = await this.db.$transaction((tx) => this.startSession(tx, user.id, client));
    return { user: toUserDto(user), tokens };
  }

  /** Used by the authenticate middleware on every protected request. */
  async authenticate(accessToken: string): Promise<AuthContext | null> {
    const claims = await this.tokens.verifyAccessToken(accessToken);
    if (!claims) return null;

    const session = await this.repo.findSessionWithUser(this.db, claims.sessionId);
    if (
      !session ||
      session.userId !== claims.userId ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      return null;
    }

    return {
      userId: session.userId,
      sessionId: session.id,
      platformRole: session.user.platformRole,
    };
  }

  async refresh(refreshToken: string, csrf: { header?: string; cookie?: string }) {
    const now = new Date();
    const tokenHash = this.tokens.hashRefreshToken(refreshToken);

    // The transaction returns an outcome instead of throwing, so a revocation is committed.
    const outcome = await this.db.$transaction(async (tx) => {
      const found = await this.repo.findRefreshToken(tx, tokenHash);
      if (!found) return { kind: 'invalid' } as const;

      const { session } = found;
      if (!this.tokens.isValidCsrf(session.id, csrf.header, csrf.cookie)) {
        return { kind: 'csrf' } as const;
      }
      if (session.revokedAt || session.expiresAt <= now || !session.user.isActive) {
        return { kind: 'invalid' } as const;
      }
      if (found.usedAt) {
        if (now.getTime() - found.usedAt.getTime() <= REUSE_GRACE_MS) {
          return { kind: 'race' } as const;
        }
        await this.repo.revokeSession(tx, session.id, session.userId);
        return { kind: 'invalid' } as const;
      }
      if (found.expiresAt <= now) return { kind: 'invalid' } as const;
      if (!(await this.repo.claimRefreshToken(tx, found.id, now))) {
        return { kind: 'race' } as const;
      }

      await this.repo.touchSession(tx, session.id, now);
      return {
        kind: 'ok',
        user: toUserDto(session.user),
        tokens: await this.issueTokens(tx, session.userId, session.id, session.expiresAt),
      } as const;
    });

    switch (outcome.kind) {
      case 'ok':
        return outcome;
      case 'race':
        throw new UnauthorizedError('Session was just refreshed', 'REFRESH_RACE');
      case 'csrf':
        throw new ForbiddenError('Invalid CSRF token', 'BAD_CSRF');
      case 'invalid':
        throw invalidSession();
    }
  }

  async logout(auth: AuthContext) {
    await this.repo.revokeSession(this.db, auth.sessionId, auth.userId);
  }

  async logoutAll(auth: AuthContext) {
    await this.repo.revokeUserSessions(this.db, auth.userId);
  }

  async getProfile(auth: AuthContext): Promise<UserDto> {
    return toUserDto(await this.requireUser(auth.userId));
  }

  async updateProfile(auth: AuthContext, input: UpdateProfileInput): Promise<UserDto> {
    return toUserDto(await this.users.update(this.db, auth.userId, input));
  }

  async changePassword(auth: AuthContext, input: ChangePasswordInput) {
    const user = await this.requireUser(auth.userId);
    if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
      throw new ValidationError([
        { path: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }

    const passwordHash = await hashPassword(input.newPassword);
    await this.db.$transaction(async (tx) => {
      await this.users.update(tx, user.id, { passwordHash });
      await this.repo.revokeUserSessions(tx, user.id, auth.sessionId);
    });
  }

  async listSessions(auth: AuthContext): Promise<SessionDto[]> {
    const sessions = await this.repo.listActiveSessions(this.db, auth.userId, new Date());
    return sessions.map((session) => ({
      id: session.id,
      userAgent: session.userAgent,
      ip: session.ip,
      createdAt: session.createdAt.toISOString(),
      lastUsedAt: session.lastUsedAt.toISOString(),
      current: session.id === auth.sessionId,
    }));
  }

  async revokeSession(auth: AuthContext, sessionId: string) {
    if (!(await this.repo.revokeSession(this.db, sessionId, auth.userId))) {
      throw new NotFoundError('Session');
    }
  }

  private async requireUser(userId: string) {
    const user = await this.users.findById(this.db, userId);
    if (!user) throw invalidSession();
    return user;
  }

  private async startSession(tx: DbClient, userId: string, client: ClientInfo) {
    const session = await this.repo.createSession(tx, {
      userId,
      ...client,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });
    return this.issueTokens(tx, userId, session.id, session.expiresAt);
  }

  private async issueTokens(
    tx: DbClient,
    userId: string,
    sessionId: string,
    sessionExpiresAt: Date,
  ): Promise<IssuedTokens> {
    const refresh = this.tokens.createRefreshToken();
    const refreshExpiresAt = new Date(
      Math.min(Date.now() + REFRESH_TTL_MS, sessionExpiresAt.getTime()),
    );
    await this.repo.createRefreshToken(tx, {
      sessionId,
      tokenHash: refresh.hash,
      expiresAt: refreshExpiresAt,
    });

    return {
      accessToken: await this.tokens.signAccessToken(userId, sessionId),
      refreshToken: refresh.token,
      refreshExpiresAt,
      csrfToken: this.tokens.csrfToken(sessionId),
      sessionExpiresAt,
    };
  }
}
