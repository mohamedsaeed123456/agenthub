<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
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
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { tasksApi } from '../api/tasks.api';

const { t } = useI18n();

const tasks = ref<TaskDto[]>([]);
const companies = ref<CompanyDto[]>([]);
const status = ref<'open' | 'done' | 'all'>('open');
const loading = ref(true);
const error = ref<string | null>(null);
const showForm = ref(false);
const busyId = ref<string | null>(null);

const companyOptions = computed(() =>
  companies.value
    .filter((c) => !c.archivedAt)
    .map((c) => ({ value: c.id, label: c.name })),
);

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
    await loadTasks();
  },
);

const priorityTone: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-amber-50 text-amber-800',
  HIGH: 'bg-red-50 text-red-700',
};

const priorityBar: Record<string, string> = {
  LOW: 'task-priority-bar-low',
  MEDIUM: 'task-priority-bar-medium',
  HIGH: 'task-priority-bar-high',
};

const priorityLabel = (priority: string) => {
  if (priority === 'LOW') return t('priorityLow');
  if (priority === 'HIGH') return t('priorityHigh');
  return t('priorityMedium');
};

async function loadTasks() {
  error.value = null;
  try {
    tasks.value = await tasksApi.list({ status: status.value });
  } catch (e) {
    error.value = toMessage(e);
  }
}

async function load() {
  try {
    companies.value = await companiesApi.list();
    if (companyOptions.value[0]) form.values.companyId = companyOptions.value[0].value;
    await loadTasks();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
}

async function setStatus(next: 'open' | 'done' | 'all') {
  status.value = next;
  loading.value = true;
  await loadTasks();
  loading.value = false;
}

async function toggleComplete(task: TaskDto) {
  busyId.value = task.id;
  try {
    if (task.completedAt) await tasksApi.reopen(task.id);
    else await tasksApi.complete(task.id);
    await loadTasks();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busyId.value = null;
  }
}

onMounted(load);
</script>

<template>
  <PageHeader :title="t('tasksTitle')" :description="t('tasksDesc')">
    <template #actions>
      <BaseButton class="w-full sm:w-auto" :disabled="!companyOptions.length" @click="showForm = !showForm">
        {{ showForm ? t('tasksClose') : t('tasksNew') }}
      </BaseButton>
    </template>
  </PageHeader>

  <FormAlert :message="error" />

  <div class="mb-5 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <BaseButton
      v-for="opt in statusOptions"
      :key="opt.value"
      size="sm"
      class="shrink-0"
      :variant="status === opt.value ? 'primary' : 'secondary'"
      @click="setStatus(opt.value)"
    >
      {{ opt.label }}
    </BaseButton>
  </div>

  <form
    v-if="showForm"
    class="surface-card mb-6 grid animate-[fadeIn_0.25s_ease] gap-4 p-4 sm:p-5 sm:grid-cols-2"
    novalidate
    @submit.prevent="form.handleSubmit"
  >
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
    <div class="sm:col-span-2">
      <BaseButton type="submit" class="w-full sm:w-auto" :loading="form.submitting.value">
        {{ t('tasksCreate') }}
      </BaseButton>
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
    v-else-if="!tasks.length"
    :title="t('tasksEmptyTitle')"
    :description="t('tasksEmptyDesc')"
  >
    <template #actions>
      <BaseButton @click="showForm = true">{{ t('tasksNew') }}</BaseButton>
    </template>
  </EmptyState>

  <ul v-else class="flex flex-col gap-3">
    <li
      v-for="task in tasks"
      :key="task.id"
      class="surface-card surface-card-hover group relative overflow-hidden"
    >
      <div
        class="absolute inset-y-0 start-0 w-1.5"
        :class="priorityBar[task.priority]"
        aria-hidden="true"
      />

      <div
        class="flex flex-col gap-4 p-4 ps-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5 sm:ps-6"
      >
        <div class="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
          <button
            type="button"
            class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition sm:mt-0"
            :class="
              task.completedAt
                ? 'border-brand/30 bg-brand/10 text-brand'
                : 'border-line bg-mist text-muted hover:border-brand/40 hover:text-brand'
            "
            :aria-label="task.completedAt ? t('tasksReopen') : t('tasksComplete')"
            :disabled="busyId === task.id"
            @click="toggleComplete(task)"
          >
            <span class="text-lg leading-none">{{ task.completedAt ? '✓' : '○' }}</span>
          </button>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2
                class="font-display text-base font-semibold text-ink sm:text-lg"
                :class="task.completedAt ? 'line-through opacity-55' : ''"
              >
                {{ task.title }}
              </h2>
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
                :class="priorityTone[task.priority]"
              >
                {{ priorityLabel(task.priority) }}
              </span>
            </div>

            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted sm:text-sm">
              <span
                class="inline-flex items-center rounded-lg bg-mist-2 px-2 py-1 font-medium text-ink/80"
              >
                {{ task.companyName }}
              </span>
              <span v-if="task.dueDate">{{ t('tasksDueLabel') }} · {{ task.dueDate }}</span>
              <span v-if="task.assignee">
                {{ t('tasksAssignee') }} · {{ task.assignee.firstName }} {{ task.assignee.lastName }}
              </span>
            </div>

            <p
              v-if="task.description"
              class="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600"
            >
              {{ task.description }}
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch lg:flex-row">
          <BaseButton
            size="sm"
            class="w-full sm:min-w-28"
            :variant="task.completedAt ? 'secondary' : 'primary'"
            :loading="busyId === task.id"
            @click="toggleComplete(task)"
          >
            {{ task.completedAt ? t('tasksReopen') : t('tasksComplete') }}
          </BaseButton>
        </div>
      </div>
    </li>
  </ul>
</template>
