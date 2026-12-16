import type { RouteRecordRaw } from 'vue-router';

export const mcpRoutes: RouteRecordRaw[] = [
  {
    path: '/integrations',
    name: 'integrations',
    component: () => import('./views/IntegrationsView.vue'),
    meta: { requiresAuth: true, title: 'Integrations' },
  },
  {
    path: '/oauth/consent',
    name: 'oauth-consent',
    component: () => import('./views/ConsentView.vue'),
    meta: { requiresAuth: true, title: 'Authorize' },
  },
];
