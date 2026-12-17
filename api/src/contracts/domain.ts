import { z } from 'zod';
import type { PlatformRole } from './auth.js';
import { cursorPaginationQuerySchema } from '../shared/cursor.js';

export const COMPANY_ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const ACTIVITY_TYPES = [
  'CREATED',
  'UPDATED',
  'COMPLETED',
  'REOPENED',
  'ASSIGNED',
  'COMMENT_ADDED',
  'COMMENT_EDITED',
  'COMMENT_DELETED',
  'DELETED',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

const uuid = z.uuid();
const nameSchema = z.string().trim().min(1, 'Required').max(100);
const textSchema = z.string().trim().max(2000);

export const idParamsSchema = z.object({ id: uuid });
export type IdParams = z.infer<typeof idParamsSchema>;

export const taskCommentParamsSchema = z.object({
  id: uuid,
  commentId: uuid,
});
export type TaskCommentParams = z.infer<typeof taskCommentParamsSchema>;

export const companyMemberParamsSchema = z.object({
  id: uuid,
  userId: uuid,
});
export type CompanyMemberParams = z.infer<typeof companyMemberParamsSchema>;

export const listUsersQuerySchema = cursorPaginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const listCompaniesQuerySchema = cursorPaginationQuerySchema;
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;

export const updateUserSchema = z.object({
  firstName: nameSchema.optional(),
  lastName: nameSchema.optional(),
  isActive: z.boolean().optional(),
  platformRole: z.enum(['SUPER_ADMIN', 'USER']).optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

const websiteSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || z.url().safeParse(v).success, 'Enter a valid URL');

export const createCompanySchema = z.object({
  name: nameSchema,
  description: textSchema.optional().default(''),
  website: websiteSchema
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

export const updateCompanySchema = z.object({
  name: nameSchema.optional(),
  description: textSchema.optional(),
  website: websiteSchema
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v === '' || v === null ? null : v)),
  archived: z.boolean().optional(),
});
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

export const addCompanyMemberSchema = z.object({
  userId: uuid,
  role: z.enum(COMPANY_ROLES).default('MEMBER'),
});
export type AddCompanyMemberInput = z.infer<typeof addCompanyMemberSchema>;

export const updateCompanyMemberSchema = z.object({
  role: z.enum(COMPANY_ROLES),
});
export type UpdateCompanyMemberInput = z.infer<typeof updateCompanyMemberSchema>;

export const listTasksQuerySchema = cursorPaginationQuerySchema.extend({
  companyId: uuid.optional(),
  status: z.enum(['open', 'done', 'all']).optional().default('open'),
  assigneeId: uuid.optional(),
});
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const createTaskSchema = z.object({
  companyId: uuid,
  title: nameSchema.max(200),
  description: textSchema.optional().default(''),
  priority: z.enum(TASK_PRIORITIES).default('MEDIUM'),
  dueDate: z.iso.date().optional().nullable(),
  assigneeId: uuid.optional().nullable(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  title: nameSchema.max(200).optional(),
  description: textSchema.optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: z.iso.date().optional().nullable(),
  assigneeId: uuid.optional().nullable(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Required').max(4000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const updateCommentSchema = z.object({
  body: z.string().trim().min(1, 'Required').max(4000),
});
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;

export const listCommentsQuerySchema = cursorPaginationQuerySchema;
export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;

export const listActivitiesQuerySchema = cursorPaginationQuerySchema;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;

export interface UserAdminDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  platformRole: PlatformRole;
  isActive: boolean;
  createdAt: string;
}

export interface CompanyDto {
  id: string;
  name: string;
  description: string;
  website: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  myRole: CompanyRole | null;
  memberCount: number;
}

export interface CompanyMemberDto {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: CompanyRole;
  joinedAt: string;
}

export interface TaskDto {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null;
  assignee: { id: string; firstName: string; lastName: string; email: string } | null;
  createdBy: { id: string; firstName: string; lastName: string };
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStatsDto {
  companies: number;
  openTasks: number;
  doneTasks: number;
  users: number | null;
}

export interface TaskCommentDto {
  id: string;
  taskId: string;
  body: string;
  author: { id: string; firstName: string; lastName: string };
  createdAt: string;
  updatedAt: string;
}

export interface TaskActivityDto {
  id: string;
  taskId: string;
  type: ActivityType;
  changes: unknown;
  actor: { id: string; firstName: string; lastName: string };
  createdAt: string;
}
