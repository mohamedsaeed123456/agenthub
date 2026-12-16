import type { OAuthConnectionDto } from '@/shared/contracts';

export type AiClientKind = 'cursor' | 'claude' | 'chatgpt';

/** Best-effort map of an OAuth client to a Connect card. */
export function matchAiClient(conn: OAuthConnectionDto): AiClientKind | null {
  const hay = `${conn.clientName ?? ''} ${conn.clientId}`.toLowerCase();
  if (hay.includes('cursor')) return 'cursor';
  if (hay.includes('claude') || hay.includes('anthropic')) return 'claude';
  if (hay.includes('chatgpt') || hay.includes('openai') || hay.includes('codex')) return 'chatgpt';
  return null;
}

export function findConnectionForKind(
  connections: OAuthConnectionDto[],
  kind: AiClientKind,
): OAuthConnectionDto | null {
  return connections.find((conn) => matchAiClient(conn) === kind) ?? null;
}
