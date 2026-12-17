import type { LoginInput, RegisterInput, UpdateProfileInput, UserDto } from '@/shared/contracts';
import { clearCsrfToken } from '@/shared/api/http';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi } from '../api/auth.api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserDto | null>(null);
  const loaded = ref(false);
  let loading: Promise<void> | null = null;

  const isAuthenticated = computed(() => user.value !== null);
  const isSuperAdmin = computed(() => user.value?.platformRole === 'SUPER_ADMIN');

  async function load() {
    try {
      user.value = await authApi.me();
      loaded.value = true;
    } catch (error) {
      user.value = null;
      clearCsrfToken();
      // A 401 is a definite answer. Anything else (server down) is retried next time.
      loaded.value = (error as { response?: { status?: number } }).response?.status === 401;
    }
  }

  function ensureLoaded() {
    if (loaded.value) return Promise.resolve();
    loading ??= load().finally(() => (loading = null));
    return loading;
  }

  function signedIn(value: UserDto) {
    user.value = value;
    loaded.value = true;
  }

  async function login(input: LoginInput) {
    signedIn(await authApi.login(input));
  }

  async function register(input: RegisterInput) {
    signedIn(await authApi.register(input));
  }

  async function updateProfile(input: UpdateProfileInput) {
    user.value = await authApi.updateMe(input);
  }

  async function logout() {
    await authApi.logout();
    clearCsrfToken();
    user.value = null;
  }

  async function logoutAll() {
    await authApi.logoutAll();
    clearCsrfToken();
    user.value = null;
  }

  return {
    user,
    isAuthenticated,
    isSuperAdmin,
    ensureLoaded,
    login,
    register,
    updateProfile,
    logout,
    logoutAll,
  };
});
