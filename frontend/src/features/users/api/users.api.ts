import type { ApiResponse, CursorPage, UpdateUserInput, UserAdminDto } from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const usersApi = {
  async list(params?: { q?: string; cursor?: string; limit?: number }) {
    const { data } = await http.get<ApiResponse<CursorPage<UserAdminDto>>>('/users', { params });
    return data.data;
  },
  async update(id: string, input: UpdateUserInput) {
    const { data } = await http.patch<ApiResponse<UserAdminDto>>(`/users/${id}`, input);
    return data.data;
  },
};
