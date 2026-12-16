<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { UserAdminDto } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { toMessage } from '@/shared/utils/errors';
import { usersApi } from '../api/users.api';

const { t } = useI18n();
const users = ref<UserAdminDto[]>([]);
const q = ref('');
const loading = ref(true);
const error = ref<string | null>(null);
const busyId = ref<string | null>(null);

async function load() {
  error.value = null;
  loading.value = true;
  try {
    users.value = await usersApi.list(q.value.trim() || undefined);
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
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

  <form class="mb-5 flex flex-col gap-3 sm:flex-row" @submit.prevent="load">
    <div class="flex-1">
      <BaseInput v-model="q" :label="t('usersSearch')" :placeholder="t('usersSearchPh')" />
    </div>
    <div class="flex items-end">
      <BaseButton type="submit" class="w-full sm:w-auto" :loading="loading">
        {{ t('usersSearch') }}
      </BaseButton>
    </div>
  </form>

  <p v-if="loading" class="text-sm text-muted">{{ t('usersLoading') }}</p>

  <EmptyState
    v-else-if="!users.length"
    :title="t('usersEmptyTitle')"
    :description="t('usersEmptyDesc')"
  />

  <div v-else class="space-y-3 md:hidden">
    <article
      v-for="user in users"
      :key="user.id"
      class="surface-card flex flex-col gap-3 p-4"
    >
      <div>
        <p class="font-semibold text-ink">{{ user.firstName }} {{ user.lastName }}</p>
        <p class="text-sm text-muted">{{ user.email }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span class="rounded-full bg-mist-2 px-2.5 py-1 font-semibold uppercase tracking-wide text-muted">
          {{ user.platformRole === 'SUPER_ADMIN' ? t('usersSuperAdmin') : t('usersRoleUser') }}
        </span>
        <span :class="user.isActive ? 'text-success' : 'text-danger'">
          {{ user.isActive ? t('usersActive') : t('usersInactive') }}
        </span>
      </div>
      <BaseButton
        size="sm"
        class="w-full"
        :variant="user.isActive ? 'danger' : 'secondary'"
        :loading="busyId === user.id"
        @click="toggleActive(user)"
      >
        {{ user.isActive ? t('usersDeactivate') : t('usersActivate') }}
      </BaseButton>
    </article>
  </div>

  <div v-if="!loading && users.length" class="surface-card hidden overflow-x-auto md:block">
    <table class="w-full text-start text-sm">
      <thead class="border-b border-line bg-mist/80 text-xs uppercase tracking-wide text-muted">
        <tr>
          <th class="px-4 py-3 font-semibold">{{ t('usersUser') }}</th>
          <th class="px-4 py-3 font-semibold">{{ t('usersRole') }}</th>
          <th class="px-4 py-3 font-semibold">{{ t('usersStatus') }}</th>
          <th class="px-4 py-3 font-semibold">{{ t('usersActions') }}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line">
        <tr v-for="user in users" :key="user.id" class="align-middle">
          <td class="px-4 py-3">
            <p class="font-semibold text-ink">{{ user.firstName }} {{ user.lastName }}</p>
            <p class="text-muted">{{ user.email }}</p>
          </td>
          <td class="px-4 py-3">
            <span
              class="rounded-full bg-mist-2 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-muted"
            >
              {{ user.platformRole === 'SUPER_ADMIN' ? t('usersSuperAdmin') : t('usersRoleUser') }}
            </span>
          </td>
          <td class="px-4 py-3">
            <span :class="user.isActive ? 'text-success' : 'text-danger'">
              {{ user.isActive ? t('usersActive') : t('usersInactive') }}
            </span>
          </td>
          <td class="px-4 py-3">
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
</template>
