import type { RouteRecordRaw } from 'vue-router';

export const tasksRoutes: RouteRecordRaw[] = [
  {
    path: '/tasks',
    name: 'tasks',
    component: () => import('./views/TasksView.vue'),
    meta: { requiresAuth: true, title: 'Tasks' },
  },
  {
    path: '/tasks/:id',
    name: 'task-detail',
    component: () => import('./views/TaskDetailView.vue'),
    meta: { requiresAuth: true, title: 'Task' },
  },
];
