import type {
  ApiResponse,
  CreateCommentInput,
  CreateTaskInput,
  CursorPage,
  DashboardStatsDto,
  TaskActivityDto,
  TaskCommentDto,
  TaskDto,
  TaskPriority,
  UpdateTaskInput,
} from '@/shared/contracts';
import { http } from '@/shared/api/http';

export const tasksApi = {
  async stats() {
    const { data } = await http.get<ApiResponse<DashboardStatsDto>>('/tasks/stats/summary');
    return data.data;
  },
  async list(params?: {
    companyId?: string;
    status?: 'open' | 'done' | 'all';
    cursor?: string;
    limit?: number;
  }) {
    const { data } = await http.get<ApiResponse<CursorPage<TaskDto>>>('/tasks', { params });
    return data.data;
  },
  async get(id: string) {
    const { data } = await http.get<ApiResponse<TaskDto>>(`/tasks/${id}`);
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
  async update(id: string, input: UpdateTaskInput) {
    const { data } = await http.patch<ApiResponse<TaskDto>>(`/tasks/${id}`, input);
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
  async listComments(taskId: string, params?: { cursor?: string; limit?: number }) {
    const { data } = await http.get<ApiResponse<CursorPage<TaskCommentDto>>>(
      `/tasks/${taskId}/comments`,
      { params },
    );
    return data.data;
  },
  async createComment(taskId: string, input: CreateCommentInput) {
    const { data } = await http.post<ApiResponse<TaskCommentDto>>(
      `/tasks/${taskId}/comments`,
      input,
    );
    return data.data;
  },
  async updateComment(taskId: string, commentId: string, body: string) {
    const { data } = await http.patch<ApiResponse<TaskCommentDto>>(
      `/tasks/${taskId}/comments/${commentId}`,
      { body },
    );
    return data.data;
  },
  async removeComment(taskId: string, commentId: string) {
    await http.delete(`/tasks/${taskId}/comments/${commentId}`);
  },
  async listActivities(taskId: string, params?: { cursor?: string; limit?: number }) {
    const { data } = await http.get<ApiResponse<CursorPage<TaskActivityDto>>>(
      `/tasks/${taskId}/activities`,
      { params },
    );
    return data.data;
  },
};
