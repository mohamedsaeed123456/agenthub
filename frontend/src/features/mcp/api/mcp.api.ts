import type {
  ApiResponse,
  McpConnectionInfoDto,
  McpInvocationDto,
  OAuthConnectionDto,
  OAuthConsentResultDto,
  OAuthPendingDto,
} from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const mcpApi = {
  async info() {
    const { data } = await http.get<ApiResponse<McpConnectionInfoDto>>('/oauth/info');
    return data.data;
  },
  async pending(requestId: string) {
    const { data } = await http.get<ApiResponse<OAuthPendingDto>>(`/oauth/pending/${requestId}`);
    return data.data;
  },
  async consent(requestId: string, approve: boolean) {
    const { data } = await http.post<ApiResponse<OAuthConsentResultDto>>('/oauth/consent', {
      requestId,
      approve,
    });
    return data.data;
  },
  async connections() {
    const { data } = await http.get<ApiResponse<OAuthConnectionDto[]>>('/oauth/connections');
    return data.data;
  },
  async revoke(clientId: string) {
    await http.delete(`/oauth/connections/${encodeURIComponent(clientId)}`);
  },
  async invocations() {
    const { data } = await http.get<ApiResponse<McpInvocationDto[]>>('/oauth/invocations');
    return data.data;
  },
};
