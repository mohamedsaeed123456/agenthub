import { z } from 'zod';

export const MCP_SCOPES = [
  'stats:read',
  'companies:read',
  'companies:write',
  'tasks:read',
  'tasks:write',
  'users:read',
  'users:write',
] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export const MCP_TRANSPORTS = ['HTTP'] as const;
export type McpTransport = (typeof MCP_TRANSPORTS)[number];

export const oauthConsentSchema = z.object({
  requestId: z.string().uuid(),
  approve: z.boolean(),
});
export type OAuthConsentInput = z.infer<typeof oauthConsentSchema>;

export interface OAuthPendingDto {
  requestId: string;
  clientId: string;
  clientName: string | null;
  scopes: McpScope[];
  redirectUri: string;
}

export interface OAuthConsentResultDto {
  redirectUrl: string;
}

export interface OAuthConnectionDto {
  clientId: string;
  clientName: string | null;
  scopes: McpScope[];
  createdAt: string;
  lastTokenAt: string;
}

export interface McpInvocationDto {
  id: string;
  clientId: string | null;
  clientName: string | null;
  transport: McpTransport;
  toolName: string;
  success: boolean;
  errorCode: string | null;
  durationMs: number;
  createdAt: string;
}

export interface McpConnectionInfoDto {
  mcpUrl: string;
  issuerUrl: string;
  scopes: McpScope[];
}
