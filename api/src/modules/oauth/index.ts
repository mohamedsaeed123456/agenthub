import { mcpAuthRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import type { RequestHandler, Router } from 'express';
import { MCP_SCOPES } from '../../contracts/index.js';
import type { Env } from '../../config/env.js';
import type { Db } from '../../db/client.js';
import type { AuthService } from '../auth/auth.service.js';
import { OAuthController } from './oauth.controller.js';
import { MeridianOAuthProvider } from './oauth.provider.js';
import { OAuthRepository } from './oauth.repository.js';
import { oauthAppRouter } from './oauth.routes.js';
import { OAuthService } from './oauth.service.js';
import { mcpIssuerUrl, mcpResourceUrl } from './oauth.urls.js';

export { MeridianOAuthProvider } from './oauth.provider.js';
export { mcpIssuerUrl, mcpResourceMetadataUrl, mcpResourceUrl } from './oauth.urls.js';

export interface OAuthModule {
  /** Mount at app root — discovery + /authorize /token /register /revoke */
  authRouter: RequestHandler;
  /** Mount under /api/v1/oauth — consent + connection management for the SPA */
  appRouter: Router;
  provider: MeridianOAuthProvider;
  service: OAuthService;
}

export function createOAuthModule(
  db: Db,
  env: Env,
  authService: AuthService,
  protect: RequestHandler[],
): OAuthModule {
  const repo = new OAuthRepository();
  const provider = new MeridianOAuthProvider(db, env, authService, repo);
  const service = new OAuthService(db, env, repo, provider);
  const controller = new OAuthController(service);

  const issuerUrl = mcpIssuerUrl(env);
  const resourceServerUrl = mcpResourceUrl(env);

  const authRouter = mcpAuthRouter({
    provider,
    issuerUrl,
    baseUrl: issuerUrl,
    resourceServerUrl,
    resourceName: 'Meridian MCP',
    scopesSupported: [...MCP_SCOPES],
    serviceDocumentationUrl: new URL('/integrations', env.APP_ORIGIN),
  });

  return {
    authRouter,
    appRouter: oauthAppRouter(controller, protect),
    provider,
    service,
  };
}
