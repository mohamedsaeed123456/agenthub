import type { McpTransport } from '../../contracts/index.js';
import type { Db } from '../../db/client.js';
import type { Logger } from '../../shared/logger.js';

export interface McpInvocationRecord {
  userId: string;
  clientId: string | null;
  clientName: string | null;
  transport: McpTransport;
  toolName: string;
  success: boolean;
  errorCode?: string;
  durationMs: number;
}

/**
 * Every MCP tool call is logged (structured log, always) and written to an append-only
 * audit table (best effort). Many users will share this server, so every call must be
 * attributable: who, which OAuth client, which tool, how long, and whether it succeeded.
 */
export class McpAuditLogger {
  constructor(
    private readonly db: Db,
    private readonly logger: Logger,
  ) {}

  async record(entry: McpInvocationRecord): Promise<void> {
    this.logger.info({ mcp: entry }, 'mcp.tool_call');

    try {
      await this.db.mcpInvocation.create({
        data: {
          userId: entry.userId,
          clientId: entry.clientId,
          clientName: entry.clientName,
          transport: entry.transport,
          toolName: entry.toolName,
          success: entry.success,
          errorCode: entry.errorCode ?? null,
          durationMs: entry.durationMs,
        },
      });
    } catch (error) {
      this.logger.error({ err: error }, 'Failed to write mcp invocation audit row');
    }
  }
}
