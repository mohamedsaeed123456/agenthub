/** Build vendor install / handoff links for Meridian MCP (OAuth — URL only, no secrets). */

export function cursorInstallUrl(mcpUrl: string, name = 'meridian'): string {
  const config = btoa(JSON.stringify({ url: mcpUrl }));
  const params = new URLSearchParams({ name, config });
  return `https://cursor.com/install-mcp?${params.toString()}`;
}

export function claudeInstallUrl(mcpUrl: string, displayName = 'Meridian'): string {
  const params = new URLSearchParams({
    modal: 'add-custom-connector',
    connectorName: displayName,
    connectorUrl: mcpUrl,
  });
  return `https://claude.ai/customize/connectors?${params.toString()}`;
}

export const CHATGPT_PLUGINS_URL = 'https://chatgpt.com/plugins';
