import type { Env } from '../../config/env.js';
import {
  MCP_SCOPES,
  type McpInvocationDto,
  type McpScope,
  type OAuthConnectionDto,
  type OAuthPendingDto,
} from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { NotFoundError, ValidationError } from '../../shared/errors.js';
import type { MeridianOAuthProvider } from './oauth.provider.js';
import type { OAuthRepository } from './oauth.repository.js';
import { mcpIssuerUrl, mcpResourceUrl } from './oauth.urls.js';

export class OAuthService {
  constructor(
    private readonly db: Db,
    private readonly env: Env,
    private readonly repo: OAuthRepository,
    private readonly provider: MeridianOAuthProvider,
  ) {}

  connectionInfo() {
    return {
      mcpUrl: mcpResourceUrl(this.env).href,
      issuerUrl: mcpIssuerUrl(this.env).href,
      scopes: [...MCP_SCOPES],
    };
  }

  async getPending(auth: AuthContext, requestId: string): Promise<OAuthPendingDto> {
    void auth;
    const pending = await this.repo.findPending(this.db, requestId);
    if (!pending || pending.expiresAt <= new Date()) {
      throw new NotFoundError('Authorization request');
    }
    const client = await this.repo.findClient(this.db, pending.clientId);
    return {
      requestId: pending.id,
      clientId: pending.clientId,
      clientName: client?.clientName ?? null,
      scopes: pending.scopes as McpScope[],
      redirectUri: pending.redirectUri,
    };
  }

  async consent(auth: AuthContext, requestId: string, approve: boolean) {
    const redirectUrl = await this.provider.completeConsent(auth.userId, requestId, approve);
    if (!redirectUrl) throw new NotFoundError('Authorization request');
    return { redirectUrl };
  }

  async listConnections(auth: AuthContext): Promise<OAuthConnectionDto[]> {
    const rows = await this.repo.listActiveConnections(this.db, auth.userId);
    const out: OAuthConnectionDto[] = [];
    for (const row of rows) {
      const client = await this.repo.findClient(this.db, row.clientId);
      out.push({
        clientId: row.clientId,
        clientName: client?.clientName ?? null,
        scopes: row.scopes as McpScope[],
        createdAt: row.approvedAt.toISOString(),
        lastTokenAt: row.updatedAt.toISOString(),
      });
    }
    return out;
  }

  async revokeConnection(auth: AuthContext, clientId: string) {
    if (!clientId.trim()) {
      throw new ValidationError([{ path: 'clientId', message: 'clientId is required' }]);
    }
    await this.repo.revokeUserClient(this.db, auth.userId, clientId);
  }

  async listInvocations(auth: AuthContext): Promise<McpInvocationDto[]> {
    const rows = await this.repo.listInvocations(this.db, auth.userId, 50);
    return rows.map((row) => ({
      id: row.id,
      clientId: row.clientId,
      clientName: row.clientName,
      transport: 'HTTP' as const,
      toolName: row.toolName,
      success: row.success,
      errorCode: row.errorCode,
      durationMs: row.durationMs,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
