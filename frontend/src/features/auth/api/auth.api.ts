import type {
  ApiResponse,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  SessionDto,
  UpdateProfileInput,
  UserDto,
} from '@/shared/contracts';
import { http } from '@/shared/api/http';

const data = <T>(response: { data: ApiResponse<T> }) => response.data.data;

export const authApi = {
  register: (input: RegisterInput) =>
    http.post<ApiResponse<UserDto>>('/auth/register', input).then(data),
  login: (input: LoginInput) => http.post<ApiResponse<UserDto>>('/auth/login', input).then(data),
  logout: () => http.post('/auth/logout'),
  logoutAll: () => http.post('/auth/logout-all'),
  me: () => http.get<ApiResponse<UserDto>>('/auth/me').then(data),
  updateMe: (input: UpdateProfileInput) =>
    http.patch<ApiResponse<UserDto>>('/auth/me', input).then(data),
  changePassword: (input: ChangePasswordInput) => http.put('/auth/me/password', input),
  sessions: () => http.get<ApiResponse<SessionDto[]>>('/auth/sessions').then(data),
  revokeSession: (id: string) => http.delete(`/auth/sessions/${id}`),
};
