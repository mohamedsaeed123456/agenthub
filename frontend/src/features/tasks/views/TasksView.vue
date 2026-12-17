<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import type { CompanyDto, TaskDto } from '@/shared/contracts';
import { createTaskSchema } from '@/shared/contracts';
import { companiesApi } from '@/features/companies/api/companies.api';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import BaseSelect from '@/shared/components/BaseSelect.vue';
import BaseTextarea from '@/shared/components/BaseTextarea.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useCursorPage } from '@/shared/composables/useCursorPage';
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { tasksApi } from '../api/tasks.api';

const { t } = useI18n();
const router = useRouter();

const companies = ref<CompanyDto[]>([]);
const status = ref<'open' | 'done' | 'all'>('all');
const companyFilter = ref('');
const search = ref('');
const view = ref<'table' | 'board'>('table');
const showForm = ref(false);
const busyId = ref<string | null>(null);

const {
  items: tasks,
  hasMore,
  loading,
  loadingMore,
  error,
  refresh,
  loadMore,
} = useCursorPage((cursor) =>
  tasksApi.list({
    status: status.value,
    companyId: companyFilter.value || undefined,
    cursor,
    limit: 20,
  }),
);

const companyOptions = computed(() =>
  companies.value
    .filter((c) => !c.archivedAt)
    .map((c) => ({ value: c.id, label: c.name })),
);

const companyFilterOptions = computed(() => [
  { value: '', label: t('tasksFilterAllCompanies') },
  ...companyOptions.value,
]);

const priorityOptions = computed(() => [
  { value: 'LOW', label: t('priorityLow') },
  { value: 'MEDIUM', label: t('priorityMedium') },
  { value: 'HIGH', label: t('priorityHigh') },
]);

const statusOptions = computed(
  () =>
    [
      { value: 'open' as const, label: t('tasksOpen') },
      { value: 'done' as const, label: t('tasksDone') },
      { value: 'all' as const, label: t('tasksAll') },
    ] as const,
);

const visibleTasks = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return tasks.value;
  return tasks.value.filter(
    (task) =>
      task.title.toLowerCase().includes(q) ||
      task.companyName.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q),
  );
});

const openTasks = computed(() => visibleTasks.value.filter((task) => !task.completedAt));
const doneTasks = computed(() => visibleTasks.value.filter((task) => task.completedAt));

const form = useForm(
  createTaskSchema,
  {
    companyId: '',
    title: '',
    description: '',
    priority: 'MEDIUM' as const,
    dueDate: '',
    assigneeId: '',
  },
  async (input) => {
    await tasksApi.create(input);
    showForm.value = false;
    form.reset();
    if (companyOptions.value[0]) form.values.companyId = companyOptions.value[0].value;
    await refresh();
  },
);

const priorityTone: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-amber-50 text-amber-800 ring-1 ring-amber-100',
  HIGH: 'bg-red-50 text-red-700 ring-1 ring-red-100',
};

const statusTone = (done: boolean) =>
  done
    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
    : 'bg-sky-50 text-sky-800 ring-1 ring-sky-100';

const priorityLabel = (priority: string) => {
  if (priority === 'LOW') return t('priorityLow');
  if (priority === 'HIGH') return t('priorityHigh');
  return t('priorityMedium');
};

async function loadCompanies() {
  const result = await companiesApi.list({ limit: 100 });
  companies.value = result.items;
  if (companyOptions.value[0]) form.values.companyId = companyOptions.value[0].value;
}

async function load() {
  try {
    await loadCompanies();
    await refresh();
  } catch (e) {
    error.value = toMessage(e);
  }
}

watch([status, companyFilter], async () => {
  try {
    await refresh();
  } catch (e) {
    error.value = toMessage(e);
  }
});

async function onLoadMore() {
  try {
    await loadMore();
  } catch (e) {
    error.value = toMessage(e);
  }
}

async function toggleComplete(task: TaskDto) {
  busyId.value = task.id;
  try {
    if (task.completedAt) await tasksApi.reopen(task.id);
    else await tasksApi.complete(task.id);
    await refresh();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busyId.value = null;
  }
}

function openTask(id: string) {
  void router.push(`/tasks/${id}`);
}

onMounted(load);
</script>

<template>
  <PageHeader :title="t('tasksTitle')" :description="t('tasksDesc')">
    <template #actions>
      <BaseButton :disabled="!companyOptions.length" @click="showForm = !showForm">
        {{ showForm ? t('tasksClose') : t('tasksNew') }}
      </BaseButton>
    </template>
  </PageHeader>

  <FormAlert :message="error" />

  <!-- Toolbar: search + filters + view (Linear/Notion-style) -->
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
          :placeholder="t('tasksSearchPh')"
          class="h-10 w-full rounded-xl border border-line bg-mist/60 pe-3 ps-9 text-sm text-ink placeholder:text-muted focus-ring"
        />
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div
          class="inline-flex rounded-xl border border-line bg-mist/50 p-1"
          role="tablist"
          :aria-label="t('usersStatus')"
        >
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            type="button"
            role="tab"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="
              status === opt.value
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            "
            :aria-selected="status === opt.value"
            @click="status = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>

        <select
          v-model="companyFilter"
          class="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus-ring"
        >
          <option v-for="opt in companyFilterOptions" :key="opt.value || 'all'" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>

        <div class="inline-flex rounded-xl border border-line bg-mist/50 p-1" role="tablist">
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="view === 'table' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'"
            @click="view = 'table'"
          >
            {{ t('tasksViewTable') }}
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="view === 'board' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'"
            @click="view = 'board'"
          >
            {{ t('tasksViewBoard') }}
          </button>
        </div>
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
      <h2 class="font-display text-base font-semibold text-ink">{{ t('tasksNew') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('tasksCreateHint') }}</p>
    </div>
    <FormAlert class="sm:col-span-2" :message="form.formError.value" />
    <BaseSelect
      v-model="form.values.companyId"
      :label="t('tasksCompany')"
      :options="companyOptions"
      :error="form.errors.value.companyId"
    />
    <BaseSelect
      v-model="form.values.priority"
      :label="t('tasksPriority')"
      :options="priorityOptions"
      :error="form.errors.value.priority"
    />
    <div class="sm:col-span-2">
      <BaseInput v-model="form.values.title" :label="t('tasksTitleField')" :error="form.errors.value.title" />
    </div>
    <BaseInput
      v-model="form.values.dueDate"
      :label="t('tasksDue')"
      type="date"
      :error="form.errors.value.dueDate"
    />
    <div class="sm:col-span-2">
      <BaseTextarea
        v-model="form.values.description"
        :label="t('tasksDescription')"
        :error="form.errors.value.description"
      />
    </div>
    <div class="flex flex-wrap gap-2 sm:col-span-2">
      <BaseButton type="submit" :loading="form.submitting.value">{{ t('tasksCreate') }}</BaseButton>
      <BaseButton type="button" variant="secondary" @click="showForm = false">{{ t('tasksClose') }}</BaseButton>
    </div>
  </form>

  <p v-if="loading" class="text-sm text-muted">{{ t('tasksLoading') }}</p>

  <EmptyState
    v-else-if="!companyOptions.length"
    :title="t('tasksCompanyFirstTitle')"
    :description="t('tasksCompanyFirstDesc')"
  >
    <template #actions>
      <RouterLink to="/companies">
        <BaseButton>{{ t('tasksGoCompanies') }}</BaseButton>
      </RouterLink>
    </template>
  </EmptyState>

  <EmptyState
    v-else-if="!visibleTasks.length"
    :title="t('tasksEmptyTitle')"
    :description="t('tasksEmptyDesc')"
  >
    <template #actions>
      <BaseButton @click="showForm = true">{{ t('tasksNew') }}</BaseButton>
    </template>
  </EmptyState>

  <template v-else>
    <!-- Table -->
    <div v-if="view === 'table'" class="surface-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[56rem] border-collapse text-start text-sm">
          <thead>
            <tr class="border-b border-line bg-mist/70 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('tasksTitleField') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('tasksCompany') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('tasksPriority') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('tasksDue') }}</th>
              <th class="px-5 py-3.5 text-start sm:px-6">{{ t('usersStatus') }}</th>
              <th class="px-5 py-3.5 text-end sm:px-6">{{ t('usersActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="task in visibleTasks"
              :key="task.id"
              class="group border-b border-line/80 last:border-b-0 transition hover:bg-mist/50"
            >
              <td class="px-5 py-4 sm:px-6">
                <button
                  type="button"
                  class="text-start font-semibold text-ink hover:text-brand focus-ring rounded-md"
                  :class="task.completedAt ? 'line-through opacity-55' : ''"
                  @click="openTask(task.id)"
                >
                  {{ task.title }}
                </button>
                <p v-if="task.description" class="mt-1 line-clamp-1 text-xs text-muted">
                  {{ task.description }}
                </p>
              </td>
              <td class="px-5 py-4 text-muted sm:px-6">
                <span class="inline-flex max-w-[12rem] truncate rounded-lg bg-mist-2 px-2 py-1 text-xs font-medium text-ink/80">
                  {{ task.companyName }}
                </span>
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                  :class="priorityTone[task.priority]"
                >
                  {{ priorityLabel(task.priority) }}
                </span>
              </td>
              <td class="px-5 py-4 whitespace-nowrap text-muted sm:px-6">
                {{ task.dueDate || '—' }}
              </td>
              <td class="px-5 py-4 sm:px-6">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                  :class="statusTone(!!task.completedAt)"
                >
                  {{ task.completedAt ? t('tasksDone') : t('tasksOpen') }}
                </span>
              </td>
              <td class="px-5 py-4 text-end sm:px-6">
                <div class="inline-flex items-center justify-end gap-2">
                  <BaseButton size="sm" variant="ghost" @click="openTask(task.id)">
                    {{ t('tasksOpenDetail') }}
                  </BaseButton>
                  <BaseButton
                    size="sm"
                    :variant="task.completedAt ? 'secondary' : 'primary'"
                    :loading="busyId === task.id"
                    @click="toggleComplete(task)"
                  >
                    {{ task.completedAt ? t('tasksReopen') : t('tasksComplete') }}
                  </BaseButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Board -->
    <div v-else class="grid gap-4 lg:grid-cols-2">
      <section class="surface-card overflow-hidden">
        <div class="flex items-center justify-between border-b border-line bg-mist/60 px-5 py-3">
          <h2 class="text-sm font-semibold text-ink">{{ t('tasksOpen') }}</h2>
          <span class="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">
            {{ openTasks.length }}
          </span>
        </div>
        <ul class="space-y-2 p-3 sm:p-4">
          <li v-for="task in openTasks" :key="task.id">
            <button
              type="button"
              class="w-full rounded-xl border border-line bg-surface p-3.5 text-start transition hover:border-brand/35 hover:shadow-sm focus-ring"
              @click="openTask(task.id)"
            >
              <p class="font-semibold text-ink">{{ task.title }}</p>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{{ task.companyName }}</span>
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                  :class="priorityTone[task.priority]"
                >
                  {{ priorityLabel(task.priority) }}
                </span>
              </div>
            </button>
          </li>
          <li v-if="!openTasks.length" class="px-2 py-6 text-center text-sm text-muted">
            {{ t('tasksEmptyTitle') }}
          </li>
        </ul>
      </section>

      <section class="surface-card overflow-hidden">
        <div class="flex items-center justify-between border-b border-line bg-mist/60 px-5 py-3">
          <h2 class="text-sm font-semibold text-ink">{{ t('tasksDone') }}</h2>
          <span class="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">
            {{ doneTasks.length }}
          </span>
        </div>
        <ul class="space-y-2 p-3 sm:p-4">
          <li v-for="task in doneTasks" :key="task.id">
            <button
              type="button"
              class="w-full rounded-xl border border-line bg-surface p-3.5 text-start transition hover:border-brand/35 hover:shadow-sm focus-ring"
              @click="openTask(task.id)"
            >
              <p class="font-semibold text-ink line-through opacity-60">{{ task.title }}</p>
              <p class="mt-2 text-xs text-muted">{{ task.companyName }}</p>
            </button>
          </li>
          <li v-if="!doneTasks.length" class="px-2 py-6 text-center text-sm text-muted">
            {{ t('tasksEmptyTitle') }}
          </li>
        </ul>
      </section>
    </div>

    <div v-if="hasMore" class="mt-5 flex justify-center">
      <BaseButton variant="secondary" :loading="loadingMore" @click="onLoadMore">
        {{ t('loadMore') }}
      </BaseButton>
    </div>
  </template>
</template>
