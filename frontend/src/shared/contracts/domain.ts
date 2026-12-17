import { z } from 'zod';
import type { PlatformRole } from './auth';

export const COMPANY_ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

const uuid = z.uuid();
const nameSchema = z.string().trim().min(1, 'Required').max(100);
const textSchema = z.string().trim().max(2000);

const websiteSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || z.url().safeParse(v).success, 'Enter a valid URL');

export const createCompanySchema = z.object({
  name: nameSchema,
  description: textSchema.default(''),
  website: websiteSchema.default(''),
});
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

export const updateCompanySchema = z.object({
  name: nameSchema.optional(),
  description: textSchema.optional(),
  website: websiteSchema.optional(),
  archived: z.boolean().optional(),
});
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

export const createTaskSchema = z.object({
  companyId: uuid,
  title: nameSchema.max(200),
  description: textSchema.default(''),
  priority: z.enum(TASK_PRIORITIES).default('MEDIUM'),
  dueDate: z.string().default(''),
  assigneeId: z.string().default(''),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateUserSchema = z.object({
  firstName: nameSchema.optional(),
  lastName: nameSchema.optional(),
  isActive: z.boolean().optional(),
  platformRole: z.enum(['SUPER_ADMIN', 'USER']).optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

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

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Required').max(4000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const updateTaskSchema = z.object({
  title: nameSchema.max(200).optional(),
  description: textSchema.optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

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
