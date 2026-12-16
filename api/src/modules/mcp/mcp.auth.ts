import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';
import type { RequestHandler } from 'express';
import type { McpScope } from '../../contracts/index.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { UnauthorizedError } from '../../shared/errors.js';
import type { MeridianOAuthProvider } from '../oauth/index.js';
import { mcpResourceMetadataUrl, mcpResourceUrl } from '../oauth/oauth.urls.js';
import type { Env } from '../../config/env.js';

export interface McpAuthContext {
  auth: AuthContext;
  clientId: string;
  clientName: string | null;
  scopes: McpScope[];
}

declare global {
  // Express only allows extending Locals through its namespace.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      mcp?: McpAuthContext;
    }
  }
}

export function getMcpAuth(res: { locals: { mcp?: McpAuthContext } }): McpAuthContext {
  if (!res.locals.mcp) throw new UnauthorizedError();
  return res.locals.mcp;
}

/**
 * OAuth bearer auth for /mcp. On 401, includes resource_metadata so Cursor/Claude
 * start the OAuth login flow automatically.
 */
export function mcpOAuthAuth(env: Env, provider: MeridianOAuthProvider): RequestHandler[] {
  const resource = mcpResourceUrl(env);
  const bearer = requireBearerAuth({
    verifier: provider,
    resourceMetadataUrl: mcpResourceMetadataUrl(env),
    expectedResource: resource,
  });

  const toLocals: RequestHandler = async (req, res, next) => {
    try {
      const info = req.auth;
      if (!info?.extra?.userId || typeof info.extra.userId !== 'string') {
        throw new UnauthorizedError('Invalid MCP token', 'MCP_UNAUTHORIZED');
      }

      const client = await provider.clientsStore.getClient(info.clientId);

      res.locals.mcp = {
        auth: {
          userId: info.extra.userId,
          sessionId: `oauth:${info.clientId}`,
          platformRole: (info.extra.platformRole as AuthContext['platformRole']) ?? 'USER',
        },
        clientId: info.clientId,
        clientName: client?.client_name ?? null,
        scopes: info.scopes as McpScope[],
      };
      next();
    } catch (error) {
      next(error);
    }
  };

  return [bearer, toLocals];
}
