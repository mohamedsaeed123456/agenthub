import { MCP_SCOPES, type McpScope } from '../../contracts/index.js';

const allowed = new Set<string>(MCP_SCOPES);

/** Keep only Meridian MCP scopes. Empty request → all scopes (Cursor often omits scope). */
export function resolveMcpScopes(requested: string[] | undefined): McpScope[] {
  if (!requested?.length) return [...MCP_SCOPES];
  const filtered = requested.filter((scope): scope is McpScope => allowed.has(scope));
  return filtered.length ? filtered : [...MCP_SCOPES];
}
