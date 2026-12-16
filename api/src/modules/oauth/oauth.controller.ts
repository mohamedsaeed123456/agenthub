import type { RequestHandler } from 'express';
import type { OAuthConsentInput } from '../../contracts/index.js';
import { getAuth } from '../../shared/auth-context.js';
import type { OAuthService } from './oauth.service.js';

export class OAuthController {
  constructor(private readonly service: OAuthService) {}

  info: RequestHandler = (_req, res) => {
    res.json({ data: this.service.connectionInfo() });
  };

  pending: RequestHandler = async (req, res) => {
    const requestId = String(req.params.requestId ?? '');
    res.json({ data: await this.service.getPending(getAuth(res), requestId) });
  };

  consent: RequestHandler = async (_req, res) => {
    const body = res.locals.body as OAuthConsentInput;
    res.json({
      data: await this.service.consent(getAuth(res), body.requestId, body.approve),
    });
  };

  connections: RequestHandler = async (_req, res) => {
    res.json({ data: await this.service.listConnections(getAuth(res)) });
  };

  revoke: RequestHandler = async (req, res) => {
    await this.service.revokeConnection(getAuth(res), String(req.params.clientId ?? ''));
    res.status(204).end();
  };

  invocations: RequestHandler = async (_req, res) => {
    res.json({ data: await this.service.listInvocations(getAuth(res)) });
  };
}
