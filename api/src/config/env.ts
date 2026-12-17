import { z } from 'zod';

const originUrl = z
  .url()
  .transform((value) => new URL(value).origin);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
  /** Exact SPA origin (no path). Example: https://agenthub-69h.pages.dev */
  APP_ORIGIN: originUrl,
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  CSRF_SECRET: z.string().min(32),
  /** Public base URL of this API (OAuth issuer). Example: http://localhost:3001 */
  MCP_ISSUER_URL: z.url().optional(),
  /** Public MCP resource URL clients paste. Example: http://localhost:3001/mcp */
  MCP_RESOURCE_URL: z.url().optional(),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
