import type { ApiResponse, UpdateUserInput, UserAdminDto } from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const usersApi = {
  async list(q?: string) {
    const { data } = await http.get<ApiResponse<UserAdminDto[]>>('/users', {
      params: q ? { q } : undefined,
    });
    return data.data;
  },
  async update(id: string, input: UpdateUserInput) {
    const { data } = await http.patch<ApiResponse<UserAdminDto>>(`/users/${id}`, input);
    return data.data;
  },
};
