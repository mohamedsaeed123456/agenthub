import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Router } from 'express';
import type { Env } from '../../config/env.js';
import { createRateLimit } from '../../middleware/rate-limit.js';
import type { CompaniesService } from '../companies/index.js';
import type { MeridianOAuthProvider } from '../oauth/index.js';
import type { TasksService } from '../tasks/index.js';
import type { UsersService } from '../users/index.js';
import { getMcpAuth, mcpOAuthAuth } from './mcp.auth.js';
import type { McpAuditLogger } from './mcp.audit.js';
import { buildMcpServer } from './mcp.server.js';

export interface McpHttpDeps {
  env: Env;
  oauth: MeridianOAuthProvider;
  tasks: TasksService;
  companies: CompaniesService;
  users: UsersService;
  auditor: McpAuditLogger;
}

/**
 * Stateless MCP over HTTP with OAuth. Cursor/Claude discover auth via 401 +
 * resource_metadata, then complete the browser login/consent flow. No personal
 * access tokens.
 */
export function mcpHttpRouter(deps: McpHttpDeps): Router {
  const router = Router();

  router.use(createRateLimit(120));
  router.use(...mcpOAuthAuth(deps.env, deps.oauth));

  router.post('/', async (req, res, next) => {
    try {
      const mcp = getMcpAuth(res);
      const server = buildMcpServer(deps, {
        auth: mcp.auth,
        scopes: mcp.scopes,
        clientId: mcp.clientId,
        clientName: mcp.clientName,
        transport: 'HTTP',
      });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

      res.on('close', () => {
        void transport.close();
        void server.close();
      });

      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      next(error);
    }
  });

  router.get('/', (_req, res) => {
    res.status(405).json({
      error: { code: 'MCP_METHOD_NOT_ALLOWED', message: 'This MCP endpoint is stateless. Use POST.' },
    });
  });
  router.delete('/', (_req, res) => res.status(405).end());

  return router;
}
