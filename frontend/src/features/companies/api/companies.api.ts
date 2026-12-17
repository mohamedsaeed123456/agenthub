import type {
  ApiResponse,
  CompanyDto,
  CompanyMemberDto,
  CreateCompanyInput,
  CursorPage,
  UpdateCompanyInput,
} from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const companiesApi = {
  async list(params?: { cursor?: string; limit?: number }) {
    const { data } = await http.get<ApiResponse<CursorPage<CompanyDto>>>('/companies', {
      params,
    });
    return data.data;
  },
  async get(id: string) {
    const { data } = await http.get<ApiResponse<CompanyDto>>(`/companies/${id}`);
    return data.data;
  },
  async create(input: CreateCompanyInput) {
    const payload = {
      name: input.name,
      description: input.description ?? '',
      website: input.website || undefined,
    };
    const { data } = await http.post<ApiResponse<CompanyDto>>('/companies', payload);
    return data.data;
  },
  async update(id: string, input: UpdateCompanyInput) {
    const { data } = await http.patch<ApiResponse<CompanyDto>>(`/companies/${id}`, input);
    return data.data;
  },
  async members(id: string) {
    const { data } = await http.get<ApiResponse<CompanyMemberDto[]>>(`/companies/${id}/members`);
    return data.data;
  },
  async addMember(id: string, userId: string, role = 'MEMBER') {
    const { data } = await http.post<ApiResponse<CompanyMemberDto>>(`/companies/${id}/members`, {
      userId,
      role,
    });
    return data.data;
  },
  async removeMember(id: string, userId: string) {
    await http.delete(`/companies/${id}/members/${userId}`);
  },
};
