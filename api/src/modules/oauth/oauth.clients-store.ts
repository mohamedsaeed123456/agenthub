import type { OAuthRegisteredClientsStore } from '@modelcontextprotocol/sdk/server/auth/clients.js';
import type { OAuthClientInformationFull } from '@modelcontextprotocol/sdk/shared/auth.js';
import type { Db } from '../../db/client.js';

export class OAuthClientsStore implements OAuthRegisteredClientsStore {
  constructor(private readonly db: Db) {}

  async getClient(clientId: string): Promise<OAuthClientInformationFull | undefined> {
    const row = await this.db.oAuthClient.findUnique({ where: { clientId } });
    if (!row) return undefined;
    return row.metadataJson as unknown as OAuthClientInformationFull;
  }

  async registerClient(
    client: OAuthClientInformationFull,
  ): Promise<OAuthClientInformationFull> {
    await this.db.oAuthClient.create({
      data: {
        clientId: client.client_id,
        clientSecret: client.client_secret ?? null,
        clientName: client.client_name ?? null,
        redirectUris: client.redirect_uris,
        grantTypes: client.grant_types ?? ['authorization_code', 'refresh_token'],
        responseTypes: client.response_types ?? ['code'],
        tokenEndpointAuthMethod: client.token_endpoint_auth_method ?? 'none',
        clientIdIssuedAt: client.client_id_issued_at ?? Math.floor(Date.now() / 1000),
        clientSecretExpiresAt: client.client_secret_expires_at ?? null,
        metadataJson: client as unknown as object,
      },
    });
    return client;
  }
}
