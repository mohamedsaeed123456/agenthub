<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { createCompanySchema } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import BaseTextarea from '@/shared/components/BaseTextarea.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useCursorPage } from '@/shared/composables/useCursorPage';
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { companiesApi } from '../api/companies.api';

const { t } = useI18n();
const router = useRouter();
const showForm = ref(false);
const search = ref('');
const statusFilter = ref<'all' | 'active' | 'archived'>('all');

const {
  items: companies,
  hasMore,
  loading,
  loadingMore,
  error,
  refresh,
  loadMore,
} = useCursorPage((cursor) => companiesApi.list({ cursor, limit: 20 }));

const statusOptions = computed(
  () =>
    [
      { value: 'all' as const, label: t('companiesFilterAll') },
      { value: 'active' as const, label: t('companiesActive') },
      { value: 'archived' as const, label: t('companiesArchived') },
    ] as const,
);

const visibleCompanies = computed(() => {
  const q = search.value.trim().toLowerCase();
  return companies.value.filter((company) => {
    if (statusFilter.value === 'active' && company.archivedAt) return false;
    if (statusFilter.value === 'archived' && !company.archivedAt) return false;
    if (!q) return true;
    return (
      company.name.toLowerCase().includes(q) ||
      company.description.toLowerCase().includes(q) ||
      (company.website ?? '').toLowerCase().includes(q)
    );
  });
});

const canCreateFromEmpty = computed(
  () => statusFilter.value === 'all' && !search.value.trim() && companies.value.length === 0,
);

const emptyTitle = computed(() => {
  if (statusFilter.value === 'archived') return t('companiesEmptyArchivedTitle');
  if (statusFilter.value === 'active') return t('companiesEmptyActiveTitle');
  if (search.value.trim()) return t('companiesEmptySearchTitle');
  return t('companiesEmptyTitle');
});

const emptyDesc = computed(() => {
  if (statusFilter.value === 'archived') return t('companiesEmptyArchivedDesc');
  if (statusFilter.value === 'active') return t('companiesEmptyActiveDesc');
  if (search.value.trim()) return t('companiesEmptySearchDesc');
  return t('companiesEmptyDesc');
});

const form = useForm(
  createCompanySchema,
  { name: '', description: '', website: '' },
  async (input) => {
    await companiesApi.create(input);
    showForm.value = false;
    form.reset();
    await refresh();
  },
);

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

function openCompany(id: string) {
  void router.push(`/companies/${id}`);
}

onMounted(load);
</script>

<template>
  <PageHeader :title="t('companiesTitle')" :description="t('companiesDesc')">
    <template #actions>
      <BaseButton @click="showForm = !showForm">
        {{ showForm ? t('companiesClose') : t('companiesNew') }}
      </BaseButton>
    </template>
  </PageHeader>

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
          v-model="search"
          type="search"
          :placeholder="t('companiesSearchPh')"
          class="h-10 w-full rounded-xl border border-line bg-mist/60 pe-3 ps-9 text-sm text-ink placeholder:text-muted focus-ring"
        />
      </div>

      <div
        class="inline-flex rounded-xl border border-line bg-mist/50 p-1"
        role="tablist"
        :aria-label="t('companiesStatus')"
      >
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          type="button"
          role="tab"
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
          :class="
            statusFilter === opt.value
              ? 'bg-surface text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          "
          :aria-selected="statusFilter === opt.value"
          @click="statusFilter = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>
  </div>

  <form
    v-if="showForm"
    class="surface-card mb-4 grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
    novalidate
    @submit.prevent="form.handleSubmit"
  >
    <div class="sm:col-span-2">
      <h2 class="font-display text-base font-semibold text-ink">{{ t('companiesNew') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('companiesCreateHint') }}</p>
    </div>
    <FormAlert class="sm:col-span-2" :message="form.formError.value" />
    <BaseInput
      v-model="form.values.name"
      :label="t('companiesName')"
      :error="form.errors.value.name"
    />
    <BaseInput
      v-model="form.values.website"
      :label="t('companiesWebsite')"
      placeholder="https://"
      :error="form.errors.value.website"
    />
    <div class="sm:col-span-2">
      <BaseTextarea
        v-model="form.values.description"
        :label="t('companiesDescription')"
        :error="form.errors.value.description"
      />
    </div>
    <div class="flex flex-wrap gap-2 sm:col-span-2">
      <BaseButton type="submit" :loading="form.submitting.value">{{ t('companiesCreate') }}</BaseButton>
      <BaseButton type="button" variant="secondary" @click="showForm = false">
        {{ t('companiesClose') }}
      </BaseButton>
    </div>
  </form>

  <p v-if="loading" class="text-sm text-muted">{{ t('companiesLoading') }}</p>

  <EmptyState
    v-else-if="!visibleCompanies.length"
    :title="emptyTitle"
    :description="emptyDesc"
  >
    <template v-if="canCreateFromEmpty" #actions>
      <BaseButton @click="showForm = true">{{ t('companiesCreate') }}</BaseButton>
    </template>
  </EmptyState>

  <div v-else class="space-y-4">
    <div class="surface-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[48rem] border-collapse text-start text-sm">
          <thead>
            <tr class="border-b border-line bg-mist/70 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('companiesName') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('companiesYourRole') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('companiesMembersCol') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('companiesStatus') }}</th>
              <th class="px-5 py-3.5 text-end sm:px-6">{{ t('usersActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="company in visibleCompanies"
              :key="company.id"
              class="border-b border-line/80 last:border-b-0 transition hover:bg-mist/50"
            >
              <td class="px-5 py-4 sm:px-6">
                <button
                  type="button"
                  class="rounded-md text-start font-semibold text-ink hover:text-brand focus-ring"
                  @click="openCompany(company.id)"
                >
                  {{ company.name }}
                </button>
                <p class="mt-1 line-clamp-1 text-xs text-muted">
                  {{ company.description || t('companiesNoDesc') }}
                </p>
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full bg-mist-2 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-muted ring-1 ring-line"
                >
                  {{ company.myRole ?? 'VIEW' }}
                </span>
              </td>
              <td class="px-5 py-4 text-muted sm:px-6">
                {{ t('companiesMembers', { count: company.memberCount }) }}
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                  :class="
                    company.archivedAt
                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-100'
                      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                  "
                >
                  {{ company.archivedAt ? t('companiesArchived') : t('companiesActive') }}
                </span>
              </td>
              <td class="px-5 py-4 text-end sm:px-6">
                <BaseButton size="sm" variant="secondary" @click="openCompany(company.id)">
                  {{ t('companiesOpen') }}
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
