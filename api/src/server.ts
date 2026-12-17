import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createDb } from './db/client.js';
import { createLogger } from './shared/logger.js';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const db = createDb(env.DATABASE_URL);
const app = createApp({ db, env, logger });

const server = app.listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Could not start the server');
    process.exit(1);
  }
  logger.info(
    {
      port: env.PORT,
      appOrigin: env.APP_ORIGIN,
      mcpIssuer: env.MCP_ISSUER_URL ?? null,
      mcpResource: env.MCP_RESOURCE_URL ?? null,
    },
    `API listening on http://localhost:${env.PORT}`,
  );
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await db.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
