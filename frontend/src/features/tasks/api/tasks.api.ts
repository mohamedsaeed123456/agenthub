import type {
  ApiResponse,
  CreateTaskInput,
  DashboardStatsDto,
  TaskDto,
  TaskPriority,
} from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const tasksApi = {
  async stats() {
    const { data } = await http.get<ApiResponse<DashboardStatsDto>>('/tasks/stats/summary');
    return data.data;
  },
  async list(params?: { companyId?: string; status?: 'open' | 'done' | 'all' }) {
    const { data } = await http.get<ApiResponse<TaskDto[]>>('/tasks', { params });
    return data.data;
  },
  async create(input: CreateTaskInput) {
    const payload = {
      companyId: input.companyId,
      title: input.title,
      description: input.description ?? '',
      priority: input.priority as TaskPriority,
      dueDate: input.dueDate || null,
      assigneeId: input.assigneeId || null,
    };
    const { data } = await http.post<ApiResponse<TaskDto>>('/tasks', payload);
    return data.data;
  },
  async complete(id: string) {
    const { data } = await http.post<ApiResponse<TaskDto>>(`/tasks/${id}/complete`);
    return data.data;
  },
  async reopen(id: string) {
    const { data } = await http.post<ApiResponse<TaskDto>>(`/tasks/${id}/reopen`);
    return data.data;
  },
  async remove(id: string) {
    await http.delete(`/tasks/${id}`);
  },
};
