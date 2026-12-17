import type { ActivityType, TaskActivityDto, TaskCommentDto } from '../../contracts/index.js';

type CommentRow = {
  id: string;
  taskId: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
  author: { id: string; firstName: string; lastName: string };
};

type ActivityRow = {
  id: string;
  taskId: string;
  type: ActivityType;
  changes: unknown;
  createdAt: Date;
  actor: { id: string; firstName: string; lastName: string };
};

export function toCommentDto(row: CommentRow): TaskCommentDto {
  return {
    id: row.id,
    taskId: row.taskId,
    body: row.body,
    author: row.author,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toActivityDto(row: ActivityRow): TaskActivityDto {
  return {
    id: row.id,
    taskId: row.taskId,
    type: row.type,
    changes: row.changes,
    actor: row.actor,
    createdAt: row.createdAt.toISOString(),
  };
}
