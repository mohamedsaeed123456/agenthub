import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router';
import { safeRedirect } from '@/shared/utils/redirect';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
    superAdminOnly?: boolean;
    title?: string;
  }
}

export interface AuthState {
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
}

export function resolveAccess(
  to: RouteLocationNormalized,
  auth: AuthState,
): RouteLocationRaw | true {
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  // OAuth sends already-signed-in users to /login?redirect=/oauth/consent?rid=…
  // — honor that redirect so they reach Allow instead of the dashboard.
  if (to.meta.guestOnly && auth.isAuthenticated) {
    const redirect = safeRedirect(to.query?.redirect);
    return redirect === '/' ? { name: 'dashboard' } : redirect;
  }
  if (to.meta.superAdminOnly && !auth.isSuperAdmin) return { name: 'dashboard' };
  return true;
}
