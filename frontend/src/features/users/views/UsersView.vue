<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { UserAdminDto } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useCursorPage } from '@/shared/composables/useCursorPage';
import { toMessage } from '@/shared/utils/errors';
import { usersApi } from '../api/users.api';

const { t } = useI18n();
const q = ref('');
const roleFilter = ref<'all' | 'SUPER_ADMIN' | 'USER'>('all');
const statusFilter = ref<'all' | 'active' | 'inactive'>('all');
const busyId = ref<string | null>(null);

const {
  items: users,
  hasMore,
  loading,
  loadingMore,
  error,
  refresh,
  loadMore,
} = useCursorPage((cursor) =>
  usersApi.list({ q: q.value.trim() || undefined, cursor, limit: 20 }),
);

const roleOptions = computed(
  () =>
    [
      { value: 'all' as const, label: t('usersFilterAllRoles') },
      { value: 'SUPER_ADMIN' as const, label: t('usersSuperAdmin') },
      { value: 'USER' as const, label: t('usersRoleUser') },
    ] as const,
);

const statusOptions = computed(
  () =>
    [
      { value: 'all' as const, label: t('usersFilterAllStatus') },
      { value: 'active' as const, label: t('usersActive') },
      { value: 'inactive' as const, label: t('usersInactive') },
    ] as const,
);

const visibleUsers = computed(() =>
  users.value.filter((user) => {
    if (roleFilter.value !== 'all' && user.platformRole !== roleFilter.value) return false;
    if (statusFilter.value === 'active' && !user.isActive) return false;
    if (statusFilter.value === 'inactive' && user.isActive) return false;
    return true;
  }),
);

let searchTimer: ReturnType<typeof setTimeout> | null = null;

watch(q, () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    void load();
  }, 300);
});

async function load() {
  try {
    await refresh();
  } catch (e) {
    error.value = toMessage(e);
  }
}

async function onLoadMore() {
  try {
    await loadMore();
  } catch (e) {
    error.value = toMessage(e);
  }
}

async function toggleActive(user: UserAdminDto) {
  busyId.value = user.id;
  try {
    const updated = await usersApi.update(user.id, { isActive: !user.isActive });
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u));
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busyId.value = null;
  }
}

onMounted(load);
</script>

<template>
  <PageHeader :title="t('usersTitle')" :description="t('usersDesc')" />

  <FormAlert :message="error" />

  <div class="surface-card mb-4 p-3 sm:p-4">
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="relative min-w-0 flex-1 lg:max-w-sm">
        <span
          class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted"
          aria-hidden="true"
        >
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 3.473 9.8l3.113 3.114a.75.75 0 1 0 1.06-1.06l-3.114-3.114A5.5 5.5 0 0 0 9 3.5ZM5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0Z"
              clip-rule="evenodd"
            />
          </svg>
        </span>
        <input
          v-model="q"
          type="search"
          :placeholder="t('usersSearchPh')"
          class="h-10 w-full rounded-xl border border-line bg-mist/60 pe-3 ps-9 text-sm text-ink placeholder:text-muted focus-ring"
        />
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div class="inline-flex rounded-xl border border-line bg-mist/50 p-1" role="tablist">
          <button
            v-for="opt in roleOptions"
            :key="opt.value"
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="
              roleFilter === opt.value
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            "
            @click="roleFilter = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>

        <div class="inline-flex rounded-xl border border-line bg-mist/50 p-1" role="tablist">
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="
              statusFilter === opt.value
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            "
            @click="statusFilter = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <p v-if="loading" class="text-sm text-muted">{{ t('usersLoading') }}</p>

  <EmptyState
    v-else-if="!visibleUsers.length"
    :title="t('usersEmptyTitle')"
    :description="t('usersEmptyDesc')"
  />

  <div v-else class="space-y-4">
    <div class="surface-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[48rem] border-collapse text-start text-sm">
          <thead>
            <tr class="border-b border-line bg-mist/70 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('usersUser') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('usersRole') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('usersStatus') }}</th>
              <th class="px-5 py-3.5 text-end sm:px-6">{{ t('usersActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="user in visibleUsers"
              :key="user.id"
              class="border-b border-line/80 last:border-b-0 transition hover:bg-mist/50"
            >
              <td class="px-5 py-4 sm:px-6">
                <p class="font-semibold text-ink">{{ user.firstName }} {{ user.lastName }}</p>
                <p class="mt-1 text-xs text-muted">{{ user.email }}</p>
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                  :class="
                    user.platformRole === 'SUPER_ADMIN'
                      ? 'bg-violet-50 text-violet-800 ring-1 ring-violet-100'
                      : 'bg-mist-2 text-muted ring-1 ring-line'
                  "
                >
                  {{ user.platformRole === 'SUPER_ADMIN' ? t('usersSuperAdmin') : t('usersRoleUser') }}
                </span>
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                  :class="
                    user.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                      : 'bg-red-50 text-danger ring-1 ring-red-100'
                  "
                >
                  {{ user.isActive ? t('usersActive') : t('usersInactive') }}
                </span>
              </td>
              <td class="px-5 py-4 text-end sm:px-6">
                <BaseButton
                  size="sm"
                  :variant="user.isActive ? 'danger' : 'secondary'"
                  :loading="busyId === user.id"
                  @click="toggleActive(user)"
                >
                  {{ user.isActive ? t('usersDeactivate') : t('usersActivate') }}
                </BaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="hasMore" class="flex justify-center">
      <BaseButton variant="secondary" :loading="loadingMore" @click="onLoadMore">
        {{ t('loadMore') }}
      </BaseButton>
    </div>
  </div>
</template>
