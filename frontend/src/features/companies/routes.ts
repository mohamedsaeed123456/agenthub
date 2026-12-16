import type { RouteRecordRaw } from 'vue-router';

export const companiesRoutes: RouteRecordRaw[] = [
  {
    path: '/companies',
    name: 'companies',
    component: () => import('./views/CompaniesView.vue'),
    meta: { requiresAuth: true, title: 'Companies' },
  },
  {
    path: '/companies/:id',
    name: 'company-detail',
    component: () => import('./views/CompanyDetailView.vue'),
    meta: { requiresAuth: true, title: 'Company' },
  },
];
