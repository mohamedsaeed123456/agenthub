import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import type { Db } from './db/client.js';
import { corsForApp } from './middleware/cors.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { originCheck } from './middleware/origin-check.js';
import { createRateLimit } from './middleware/rate-limit.js';
import { requestId } from './middleware/request-id.js';
import { McpAuditLogger, mcpHttpRouter } from './modules/mcp/index.js';
import { apiRouter } from './routes.js';
import type { Logger } from './shared/logger.js';

export function createApp({ db, env, logger }: { db: Db; env: Env; logger: Logger }) {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  // Order matters: see CONSTITUTION.md section 10.
  app.use(requestId);
  // CORS first so preflight + error responses always carry Access-Control-* when Origin matches.
  app.use(corsForApp(env.APP_ORIGIN));
  app.use(pinoHttp({ logger, genReqId: (_req, res) => String(res.getHeader('X-Request-Id')) }));
  app.use(
    helmet({
      // SPA on another origin must be able to call this API.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(createRateLimit(600));

  const api = apiRouter(db, env);

  // OAuth AS + discovery must be at the app root (/.well-known, /authorize, /token, …).
  app.use(api.oauth.authRouter);

  // Browser API: origin allow-list (CORS already applied above).
  app.use('/api/v1', originCheck(env.APP_ORIGIN), api.router);

  const mcpAuditor = new McpAuditLogger(db, logger);
  app.use(
    '/mcp',
    mcpHttpRouter({
      env,
      oauth: api.oauthProvider,
      tasks: api.tasksService,
      companies: api.companiesService,
      users: api.usersService,
      auditor: mcpAuditor,
    }),
  );

  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
