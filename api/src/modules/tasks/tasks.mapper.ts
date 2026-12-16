import type { TaskDto, TaskPriority } from '../../contracts/index.js';

type TaskRow = {
  id: string;
  companyId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  company: { name: string };
  assignee: { id: string; firstName: string; lastName: string; email: string } | null;
  createdBy: { id: string; firstName: string; lastName: string };
};

export function toTaskDto(task: TaskRow): TaskDto {
  return {
    id: task.id,
    companyId: task.companyId,
    companyName: task.company.name,
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null,
    assignee: task.assignee,
    createdBy: task.createdBy,
    completedAt: task.completedAt?.toISOString() ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
