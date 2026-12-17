<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BrandLogo from '@/shared/components/BrandLogo.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import LocaleSwitch from '@/shared/components/LocaleSwitch.vue';
import ThemeSwitch from '@/shared/components/ThemeSwitch.vue';
import { toMessage } from '@/shared/utils/errors';

const auth = useAuthStore();
const route = useRoute();
const { t, isRtl } = useI18n();
const error = ref<string | null>(null);
const leaving = ref(false);
const open = ref(false);

watch(
  () => route.fullPath,
  () => {
    open.value = false;
  },
);

const nav = computed(() => {
  const items = [
    { to: '/', label: t('navDashboard'), exact: true },
    { to: '/tasks', label: t('navTasks') },
    { to: '/companies', label: t('navCompanies') },
  ];
  if (auth.isSuperAdmin) {
    items.push({ to: '/users', label: t('navUsers') });
  }
  items.push({ to: '/integrations', label: t('navIntegrations') });
  return items;
});

const initials = computed(() => {
  const first = auth.user?.firstName?.[0] ?? '';
  const last = auth.user?.lastName?.[0] ?? '';
  return (first + last).toUpperCase() || 'M';
});

function isActive(to: string, exact?: boolean) {
  if (exact) return route.path === to;
  return route.path === to || route.path.startsWith(`${to}/`);
}

async function logout() {
  leaving.value = true;
  error.value = null;
  try {
    await auth.logout();
    location.assign('/login');
  } catch (e) {
    error.value = toMessage(e);
    leaving.value = false;
  }
}
</script>

<template>
  <div class="min-h-dvh lg:flex">
    <div
      v-if="open"
      class="fixed inset-0 z-40 bg-ink/45 backdrop-blur-sm lg:hidden"
      @click="open = false"
    />

    <aside
      class="fixed inset-y-0 z-50 flex h-dvh w-[min(18rem,88vw)] flex-col border-e border-shell-border bg-shell text-white shadow-2xl transition duration-300 ease-out lg:sticky lg:top-0 lg:w-72 lg:translate-x-0 lg:self-start lg:shadow-none"
      :class="[
        isRtl ? 'right-0 left-auto' : 'left-0 right-auto',
        open
          ? 'translate-x-0'
          : isRtl
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0',
      ]"
    >
      <div class="shrink-0 border-b border-shell-border px-5 py-5">
        <div class="flex items-start justify-between gap-3">
          <BrandLogo inverted />
          <div class="flex items-center gap-2">
            <ThemeSwitch tone="dark" />
            <LocaleSwitch tone="dark" />
          </div>
        </div>
        <p class="mt-3 text-xs leading-relaxed text-shell-muted">
          {{ t('brandTagline') }}
        </p>
      </div>

      <nav class="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition"
          :class="
            isActive(item.to, item.exact)
              ? 'bg-white/10 text-white shadow-inner'
              : 'text-shell-muted hover:bg-white/5 hover:text-white'
          "
          @click="open = false"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
            :class="
              isActive(item.to, item.exact)
                ? 'bg-brand text-white'
                : 'bg-white/5 text-shell-muted group-hover:bg-white/10 group-hover:text-white'
            "
          >
            {{ item.label[0] }}
          </span>
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="shrink-0 border-t border-shell-border p-4">
        <RouterLink
          to="/profile"
          class="mb-3 flex items-center gap-3 rounded-xl px-2 py-2 text-white transition hover:bg-white/5"
          @click="open = false"
        >
          <span
            class="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep font-display text-sm font-bold text-white"
          >
            {{ initials }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-semibold text-white">
              {{ auth.user?.firstName }} {{ auth.user?.lastName }}
            </span>
            <span class="block truncate text-xs text-shell-muted">{{ auth.user?.email }}</span>
          </span>
        </RouterLink>
        <BaseButton
          variant="secondary"
          class="w-full !border-shell-border !bg-white/5 !text-white hover:!bg-white/10"
          :loading="leaving"
          @click="logout"
        >
          {{ t('logout') }}
        </BaseButton>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-mist/90 px-3 py-3 backdrop-blur sm:px-4 lg:hidden"
      >
        <button
          type="button"
          class="rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink shadow-sm"
          @click="open = true"
        >
          {{ t('menu') }}
        </button>
        <div class="min-w-0 flex-1">
          <BrandLogo size="sm" />
        </div>
        <div class="flex items-center gap-2">
          <ThemeSwitch />
          <LocaleSwitch />
        </div>
      </header>

      <main
        class="mx-auto w-full max-w-6xl flex-1 space-y-4 px-3 py-5 sm:px-6 sm:py-8 lg:px-8"
      >
        <FormAlert :message="error" />
        <slot />
      </main>
    </div>
  </div>
</template>
