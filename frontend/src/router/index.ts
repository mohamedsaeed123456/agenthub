import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { authRoutes } from '@/features/auth/routes';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { companiesRoutes } from '@/features/companies/routes';
import { dashboardRoutes } from '@/features/dashboard/routes';
import { mcpRoutes } from '@/features/mcp/routes';
import { tasksRoutes } from '@/features/tasks/routes';
import { usersRoutes } from '@/features/users/routes';
import { resolveAccess } from './guards';

const routes: RouteRecordRaw[] = [
  ...dashboardRoutes,
  ...tasksRoutes,
  ...companiesRoutes,
  ...usersRoutes,
  ...mcpRoutes,
  ...authRoutes,
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/shared/views/NotFoundView.vue'),
    meta: { title: 'Page not found' },
  },
];

export function createAppRouter() {
  const router = createRouter({ history: createWebHistory(), routes });

  router.beforeEach(async (to) => {
    const auth = useAuthStore();
    await auth.ensureLoaded();
    return resolveAccess(to, auth);
  });

  router.afterEach((to) => {
    document.title = to.meta.title ? `${to.meta.title} · Meridian` : 'Meridian';
  });

  return router;
}
