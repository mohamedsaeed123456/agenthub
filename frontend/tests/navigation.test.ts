import { describe, expect, it } from 'vitest';
import type { RouteLocationNormalized } from 'vue-router';
import { resolveAccess } from '@/router/guards';
import { safeRedirect } from '@/shared/utils/redirect';

const route = (meta: RouteLocationNormalized['meta'], fullPath = '/x') =>
  ({ meta, fullPath }) as RouteLocationNormalized;

const guest = { isAuthenticated: false, isSuperAdmin: false };
const member = { isAuthenticated: true, isSuperAdmin: false };

describe('route access', () => {
  it('sends guests to login and remembers where they were going', () => {
    expect(resolveAccess(route({ requiresAuth: true }, '/profile'), guest)).toEqual({
      name: 'login',
      query: { redirect: '/profile' },
    });
  });

  it('keeps signed-in users away from guest pages', () => {
    expect(resolveAccess(route({ guestOnly: true }), member)).toEqual({ name: 'dashboard' });
  });

  it('sends signed-in users to OAuth consent when login has a redirect', () => {
    const login = {
      meta: { guestOnly: true },
      fullPath: '/login?redirect=/oauth/consent?rid=abc',
      query: { redirect: '/oauth/consent?rid=abc' },
    } as unknown as RouteLocationNormalized;
    expect(resolveAccess(login, member)).toBe('/oauth/consent?rid=abc');
  });

  it('keeps ordinary users away from admin pages', () => {
    const admin = route({ requiresAuth: true, superAdminOnly: true });
    expect(resolveAccess(admin, member)).toEqual({ name: 'dashboard' });
    expect(resolveAccess(admin, { ...member, isSuperAdmin: true })).toBe(true);
  });
});

describe('safeRedirect', () => {
  it('allows local paths only', () => {
    expect(safeRedirect('/profile?tab=1')).toBe('/profile?tab=1');
    for (const value of ['https://evil.example', '//evil.example', '/\\evil.example', undefined]) {
      expect(safeRedirect(value)).toBe('/');
    }
  });
});
