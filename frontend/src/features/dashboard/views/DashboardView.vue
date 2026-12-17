<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { tasksApi } from '@/features/tasks/api/tasks.api';
import type { DashboardStatsDto } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import PageHeader from '@/shared/components/PageHeader.vue';
import { toMessage } from '@/shared/utils/errors';

const { t } = useI18n();
const auth = useAuthStore();
const stats = ref<DashboardStatsDto | null>(null);
const error = ref<string | null>(null);
const loading = ref(true);

const welcome = computed(() => t('dashWelcome', { name: auth.user?.firstName ?? '' }));

onMounted(async () => {
  try {
    stats.value = await tasksApi.stats();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <PageHeader :title="welcome" :description="t('dashDesc')" />

  <p v-if="loading" class="text-sm text-muted">{{ t('dashLoading') }}</p>
  <p v-else-if="error" class="text-sm text-danger">{{ error }}</p>

  <div v-else-if="stats" class="grid gap-3 sm:gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <RouterLink
      to="/companies"
      class="surface-card surface-card-hover group p-4 sm:p-5"
    >
      <p class="text-sm font-semibold text-muted">{{ t('dashCompanies') }}</p>
      <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ stats.companies }}</p>
      <p class="mt-2 text-xs text-brand group-hover:underline">{{ t('dashManageCompanies') }}</p>
    </RouterLink>

    <RouterLink to="/tasks" class="surface-card surface-card-hover group p-4 sm:p-5">
      <p class="text-sm font-semibold text-muted">{{ t('dashOpenTasks') }}</p>
      <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ stats.openTasks }}</p>
      <p class="mt-2 text-xs text-brand group-hover:underline">{{ t('dashViewTasks') }}</p>
    </RouterLink>

    <div class="surface-card p-4 sm:p-5">
      <p class="text-sm font-semibold text-muted">{{ t('dashCompleted') }}</p>
      <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ stats.doneTasks }}</p>
      <p class="mt-2 text-xs text-muted">{{ t('dashDoneHint') }}</p>
    </div>

    <RouterLink
      v-if="stats.users !== null"
      to="/users"
      class="surface-card surface-card-hover group p-4 sm:p-5"
    >
      <p class="text-sm font-semibold text-muted">{{ t('dashUsers') }}</p>
      <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ stats.users }}</p>
      <p class="mt-2 text-xs text-brand group-hover:underline">{{ t('dashManageUsers') }}</p>
    </RouterLink>
    <RouterLink
      v-else
      to="/integrations"
      class="surface-card surface-card-hover group p-4 sm:p-5"
    >
      <p class="text-sm font-semibold text-muted">{{ t('dashIntegrations') }}</p>
      <p class="mt-3 font-display text-xl font-semibold text-ink">{{ t('dashAiMcp') }}</p>
      <p class="mt-2 text-xs text-brand group-hover:underline">{{ t('dashConnectAi') }}</p>
    </RouterLink>
  </div>
</template>
