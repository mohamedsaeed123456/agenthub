import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { McpScope, McpTransport } from '../../contracts/index.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { AppError, ForbiddenError } from '../../shared/errors.js';
import type { CompaniesService } from '../companies/index.js';
import type { TasksService } from '../tasks/index.js';
import type { McpAuditLogger } from './mcp.audit.js';

export interface McpServerDeps {
  tasks: TasksService;
  companies: CompaniesService;
  auditor: McpAuditLogger;
}

export interface McpToolContext {
  auth: AuthContext;
  scopes: McpScope[];
  clientId: string | null;
  clientName: string | null;
  transport: McpTransport;
}

const jsonResult = (data: unknown): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});

const errorResult = (message: string): CallToolResult => ({
  content: [{ type: 'text', text: message }],
  isError: true,
});

/**
 * Builds one MCP server instance for exactly one authenticated OAuth caller.
 * Every tool runs through `deps.tasks` / `deps.companies` — the same services the HTTP API
 * uses — so company membership and roles are enforced identically.
 */
export function buildMcpServer(deps: McpServerDeps, ctx: McpToolContext): McpServer {
  const server = new McpServer({ name: 'meridian', version: '1.0.0' });

  async function run(
    name: string,
    requiredScope: McpScope,
    fn: () => Promise<unknown>,
  ): Promise<CallToolResult> {
    const start = Date.now();
    try {
      if (!ctx.scopes.includes(requiredScope)) {
        throw new ForbiddenError(`This connection does not have the "${requiredScope}" scope`, 'MCP_SCOPE');
      }

      const data = await fn();

      await deps.auditor.record({
        userId: ctx.auth.userId,
        clientId: ctx.clientId,
        clientName: ctx.clientName,
        transport: ctx.transport,
        toolName: name,
        success: true,
        durationMs: Date.now() - start,
      });

      return jsonResult(data);
    } catch (error) {
      const message = error instanceof AppError ? error.message : 'Something went wrong';
      const code = error instanceof AppError ? error.code : 'MCP_ERROR';

      await deps.auditor.record({
        userId: ctx.auth.userId,
        clientId: ctx.clientId,
        clientName: ctx.clientName,
        transport: ctx.transport,
        toolName: name,
        success: false,
        errorCode: code,
        durationMs: Date.now() - start,
      });

      return errorResult(message);
    }
  }

  server.registerTool(
    'meridian_stats',
    {
      title: 'Meridian dashboard stats',
      description: 'Companies, open/done task counts, and (for super admins) user count.',
      inputSchema: {},
    },
    async () => run('meridian_stats', 'stats:read', () => deps.tasks.stats(ctx.auth)),
  );

  server.registerTool(
    'meridian_list_companies',
    {
      title: 'List companies',
      description: 'List companies the caller belongs to (or all companies, for super admins).',
      inputSchema: {},
    },
    async () => run('meridian_list_companies', 'companies:read', () => deps.companies.list(ctx.auth)),
  );

  server.registerTool(
    'meridian_list_tasks',
    {
      title: 'List tasks',
      description: 'List tasks visible to the caller, optionally filtered by company and status.',
      inputSchema: {
        companyId: z.string().uuid().optional().describe('Limit to one company'),
        status: z.enum(['open', 'done', 'all']).optional().describe('Defaults to "open"'),
      },
    },
    async ({ companyId, status }) =>
      run('meridian_list_tasks', 'tasks:read', () =>
        deps.tasks.list(ctx.auth, { companyId, status: status ?? 'open' }),
      ),
  );

  server.registerTool(
    'meridian_create_task',
    {
      title: 'Create task',
      description: 'Create a task inside a company the caller belongs to.',
      inputSchema: {
        companyId: z.string().uuid(),
        title: z.string().min(1).max(200),
        description: z.string().max(2000).optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        dueDate: z.string().optional().describe('ISO date, e.g. 2026-01-31'),
        assigneeId: z.string().uuid().optional().describe('Must be a member of the company'),
      },
    },
    async (input) =>
      run('meridian_create_task', 'tasks:write', () =>
        deps.tasks.create(ctx.auth, {
          companyId: input.companyId,
          title: input.title,
          description: input.description ?? '',
          priority: input.priority ?? 'MEDIUM',
          dueDate: input.dueDate ?? null,
          assigneeId: input.assigneeId ?? null,
        }),
      ),
  );

  server.registerTool(
    'meridian_complete_task',
    {
      title: 'Complete task',
      description: 'Mark a task as complete.',
      inputSchema: { taskId: z.string().uuid() },
    },
    async ({ taskId }) =>
      run('meridian_complete_task', 'tasks:write', () => deps.tasks.complete(ctx.auth, taskId)),
  );

  server.registerTool(
    'meridian_reopen_task',
    {
      title: 'Reopen task',
      description: 'Reopen a previously completed task.',
      inputSchema: { taskId: z.string().uuid() },
    },
    async ({ taskId }) =>
      run('meridian_reopen_task', 'tasks:write', () => deps.tasks.reopen(ctx.auth, taskId)),
  );

  return server;
}
