import type { Env } from '../../config/env.js';

export function mcpIssuerUrl(env: Env): URL {
  if (env.MCP_ISSUER_URL) return new URL(env.MCP_ISSUER_URL);
  return new URL(`http://localhost:${env.PORT}`);
}

export function mcpResourceUrl(env: Env): URL {
  if (env.MCP_RESOURCE_URL) return new URL(env.MCP_RESOURCE_URL);
  return new URL('/mcp', mcpIssuerUrl(env));
}

export function mcpResourceMetadataUrl(env: Env): string {
  const resource = mcpResourceUrl(env);
  const path = resource.pathname === '/' ? '' : resource.pathname;
  return new URL(`/.well-known/oauth-protected-resource${path}`, mcpIssuerUrl(env)).href;
}
