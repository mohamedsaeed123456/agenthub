import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { McpScope, McpTransport } from '../../contracts/index.js';
import type { AuthContext } from '../../shared/auth-context.js';
import { AppError, ForbiddenError } from '../../shared/errors.js';
import type { CompaniesService } from '../companies/index.js';
import type { TasksService } from '../tasks/index.js';
import type { UsersService } from '../users/index.js';
import type { McpAuditLogger } from './mcp.audit.js';

export interface McpServerDeps {
  tasks: TasksService;
  companies: CompaniesService;
  users: UsersService;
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

const cursorLimit = {
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional(),
};

/**
 * Builds one MCP server instance for exactly one authenticated OAuth caller.
 * Tools call the same services as the HTTP API so authz stays identical.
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
        throw new ForbiddenError(
          `This connection does not have the "${requiredScope}" scope`,
          'MCP_SCOPE',
        );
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

  const page = (cursor?: string, limit?: number) => ({
    cursor,
    limit: limit ?? 20,
  });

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
      inputSchema: cursorLimit,
    },
    async ({ cursor, limit }) =>
      run('meridian_list_companies', 'companies:read', () =>
        deps.companies.list(ctx.auth, page(cursor, limit)),
      ),
  );

  server.registerTool(
    'meridian_get_company',
    {
      title: 'Get company',
      description: 'Get one company by id.',
      inputSchema: { companyId: z.string().uuid() },
    },
    async ({ companyId }) =>
      run('meridian_get_company', 'companies:read', () => deps.companies.get(ctx.auth, companyId)),
  );

  server.registerTool(
    'meridian_create_company',
    {
      title: 'Create company',
      description: 'Create a company. Caller becomes OWNER.',
      inputSchema: {
        name: z.string().min(1).max(100),
        description: z.string().max(2000).optional(),
        website: z.string().max(500).optional(),
      },
    },
    async (input) =>
      run('meridian_create_company', 'companies:write', () =>
        deps.companies.create(ctx.auth, {
          name: input.name,
          description: input.description ?? '',
          website: input.website,
        }),
      ),
  );

  server.registerTool(
    'meridian_update_company',
    {
      title: 'Update company',
      description: 'Update company fields or archive/restore.',
      inputSchema: {
        companyId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(2000).optional(),
        website: z.string().max(500).nullable().optional(),
        archived: z.boolean().optional(),
      },
    },
    async ({ companyId, ...input }) =>
      run('meridian_update_company', 'companies:write', () =>
        deps.companies.update(ctx.auth, companyId, input),
      ),
  );

  server.registerTool(
    'meridian_list_company_members',
    {
      title: 'List company members',
      description: 'List members of a company.',
      inputSchema: { companyId: z.string().uuid() },
    },
    async ({ companyId }) =>
      run('meridian_list_company_members', 'companies:read', () =>
        deps.companies.listMembers(ctx.auth, companyId),
      ),
  );

  server.registerTool(
    'meridian_add_company_member',
    {
      title: 'Add company member',
      description: 'Add a user to a company.',
      inputSchema: {
        companyId: z.string().uuid(),
        userId: z.string().uuid(),
        role: z.enum(['OWNER', 'ADMIN', 'MEMBER']).optional(),
      },
    },
    async ({ companyId, userId, role }) =>
      run('meridian_add_company_member', 'companies:write', () =>
        deps.companies.addMember(ctx.auth, companyId, { userId, role: role ?? 'MEMBER' }),
      ),
  );

  server.registerTool(
    'meridian_update_company_member',
    {
      title: 'Update company member role',
      description: 'Change a member role.',
      inputSchema: {
        companyId: z.string().uuid(),
        userId: z.string().uuid(),
        role: z.enum(['OWNER', 'ADMIN', 'MEMBER']),
      },
    },
    async ({ companyId, userId, role }) =>
      run('meridian_update_company_member', 'companies:write', () =>
        deps.companies.updateMember(ctx.auth, companyId, userId, { role }),
      ),
  );

  server.registerTool(
    'meridian_remove_company_member',
    {
      title: 'Remove company member',
      description: 'Remove a user from a company.',
      inputSchema: { companyId: z.string().uuid(), userId: z.string().uuid() },
    },
    async ({ companyId, userId }) =>
      run('meridian_remove_company_member', 'companies:write', async () => {
        await deps.companies.removeMember(ctx.auth, companyId, userId);
        return { ok: true };
      }),
  );

  server.registerTool(
    'meridian_list_tasks',
    {
      title: 'List tasks',
      description: 'List tasks visible to the caller, optionally filtered by company and status.',
      inputSchema: {
        companyId: z.string().uuid().optional(),
        status: z.enum(['open', 'done', 'all']).optional(),
        ...cursorLimit,
      },
    },
    async ({ companyId, status, cursor, limit }) =>
      run('meridian_list_tasks', 'tasks:read', () =>
        deps.tasks.list(ctx.auth, {
          companyId,
          status: status ?? 'open',
          ...page(cursor, limit),
        }),
      ),
  );

  server.registerTool(
    'meridian_get_task',
    {
      title: 'Get task',
      description: 'Get one task by id.',
      inputSchema: { taskId: z.string().uuid() },
    },
    async ({ taskId }) =>
      run('meridian_get_task', 'tasks:read', () => deps.tasks.get(ctx.auth, taskId)),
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
        assigneeId: z.string().uuid().optional(),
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
    'meridian_update_task',
    {
      title: 'Update task',
      description: 'Update task fields.',
      inputSchema: {
        taskId: z.string().uuid(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        dueDate: z.string().nullable().optional(),
        assigneeId: z.string().uuid().nullable().optional(),
      },
    },
    async ({ taskId, ...input }) =>
      run('meridian_update_task', 'tasks:write', () => deps.tasks.update(ctx.auth, taskId, input)),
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

  server.registerTool(
    'meridian_delete_task',
    {
      title: 'Delete task',
      description: 'Soft-delete a task (company admin).',
      inputSchema: { taskId: z.string().uuid() },
    },
    async ({ taskId }) =>
      run('meridian_delete_task', 'tasks:write', async () => {
        await deps.tasks.remove(ctx.auth, taskId);
        return { ok: true };
      }),
  );

  server.registerTool(
    'meridian_list_task_comments',
    {
      title: 'List task comments',
      description: 'List comments on a task.',
      inputSchema: { taskId: z.string().uuid(), ...cursorLimit },
    },
    async ({ taskId, cursor, limit }) =>
      run('meridian_list_task_comments', 'tasks:read', () =>
        deps.tasks.listComments(ctx.auth, taskId, page(cursor, limit)),
      ),
  );

  server.registerTool(
    'meridian_create_task_comment',
    {
      title: 'Create task comment',
      description: 'Add a comment on a task.',
      inputSchema: { taskId: z.string().uuid(), body: z.string().min(1).max(4000) },
    },
    async ({ taskId, body }) =>
      run('meridian_create_task_comment', 'tasks:write', () =>
        deps.tasks.createComment(ctx.auth, taskId, { body }),
      ),
  );

  server.registerTool(
    'meridian_update_task_comment',
    {
      title: 'Update task comment',
      description: 'Edit a comment (author or company admin).',
      inputSchema: {
        taskId: z.string().uuid(),
        commentId: z.string().uuid(),
        body: z.string().min(1).max(4000),
      },
    },
    async ({ taskId, commentId, body }) =>
      run('meridian_update_task_comment', 'tasks:write', () =>
        deps.tasks.updateComment(ctx.auth, taskId, commentId, { body }),
      ),
  );

  server.registerTool(
    'meridian_delete_task_comment',
    {
      title: 'Delete task comment',
      description: 'Soft-delete a comment (author or company admin).',
      inputSchema: { taskId: z.string().uuid(), commentId: z.string().uuid() },
    },
    async ({ taskId, commentId }) =>
      run('meridian_delete_task_comment', 'tasks:write', async () => {
        await deps.tasks.removeComment(ctx.auth, taskId, commentId);
        return { ok: true };
      }),
  );

  server.registerTool(
    'meridian_list_task_versions',
    {
      title: 'List task versions',
      description: 'Activity / version history for a task.',
      inputSchema: { taskId: z.string().uuid(), ...cursorLimit },
    },
    async ({ taskId, cursor, limit }) =>
      run('meridian_list_task_versions', 'tasks:read', () =>
        deps.tasks.listActivities(ctx.auth, taskId, page(cursor, limit)),
      ),
  );

  server.registerTool(
    'meridian_list_users',
    {
      title: 'List users',
      description: 'List platform users (super admin only).',
      inputSchema: { q: z.string().max(100).optional(), ...cursorLimit },
    },
    async ({ q, cursor, limit }) =>
      run('meridian_list_users', 'users:read', () =>
        deps.users.list(ctx.auth, { q, ...page(cursor, limit) }),
      ),
  );

  server.registerTool(
    'meridian_get_user',
    {
      title: 'Get user',
      description: 'Get one platform user (super admin only).',
      inputSchema: { userId: z.string().uuid() },
    },
    async ({ userId }) =>
      run('meridian_get_user', 'users:read', () => deps.users.get(ctx.auth, userId)),
  );

  server.registerTool(
    'meridian_update_user',
    {
      title: 'Update user',
      description: 'Update a platform user (super admin only).',
      inputSchema: {
        userId: z.string().uuid(),
        firstName: z.string().min(1).max(100).optional(),
        lastName: z.string().min(1).max(100).optional(),
        isActive: z.boolean().optional(),
        platformRole: z.enum(['SUPER_ADMIN', 'USER']).optional(),
      },
    },
    async ({ userId, ...input }) =>
      run('meridian_update_user', 'users:write', () => deps.users.update(ctx.auth, userId, input)),
  );

  return server;
}
