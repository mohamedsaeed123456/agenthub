<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { TaskActivityDto, TaskCommentDto, TaskDto } from '@/shared/contracts';
import { createCommentSchema } from '@/shared/contracts';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseTextarea from '@/shared/components/BaseTextarea.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useCursorPage } from '@/shared/composables/useCursorPage';
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { tasksApi } from '../api/tasks.api';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const taskId = computed(() => String(route.params.id));
const task = ref<TaskDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const tab = ref<'comments' | 'versions'>('comments');
const busy = ref(false);
const editingId = ref<string | null>(null);
const editBody = ref('');

const {
  items: comments,
  hasMore: commentsHasMore,
  loading: commentsLoading,
  loadingMore: commentsLoadingMore,
  refresh: refreshComments,
  loadMore: loadMoreComments,
} = useCursorPage((cursor) => tasksApi.listComments(taskId.value, { cursor, limit: 20 }));

const {
  items: versions,
  hasMore: versionsHasMore,
  loading: versionsLoading,
  loadingMore: versionsLoadingMore,
  refresh: refreshVersions,
  loadMore: loadMoreVersions,
} = useCursorPage((cursor) => tasksApi.listActivities(taskId.value, { cursor, limit: 20 }));

const commentForm = useForm(createCommentSchema, { body: '' }, async (input) => {
  await tasksApi.createComment(taskId.value, input);
  commentForm.reset();
  await refreshComments();
  if (tab.value === 'versions') await refreshVersions();
});

const activityLabel = (row: TaskActivityDto) => {
  const map: Record<string, string> = {
    CREATED: t('activityCreated'),
    UPDATED: t('activityUpdated'),
    COMPLETED: t('activityCompleted'),
    REOPENED: t('activityReopened'),
    ASSIGNED: t('activityAssigned'),
    COMMENT_ADDED: t('activityCommentAdded'),
    COMMENT_EDITED: t('activityCommentEdited'),
    COMMENT_DELETED: t('activityCommentDeleted'),
    DELETED: t('activityDeleted'),
  };
  return map[row.type] ?? row.type;
};

async function loadTask() {
  loading.value = true;
  error.value = null;
  try {
    task.value = await tasksApi.get(taskId.value);
    await Promise.all([refreshComments(), refreshVersions()]);
  } catch (e) {
    error.value = toMessage(e);
    task.value = null;
  } finally {
    loading.value = false;
  }
}

async function toggleComplete() {
  if (!task.value) return;
  busy.value = true;
  try {
    task.value = task.value.completedAt
      ? await tasksApi.reopen(task.value.id)
      : await tasksApi.complete(task.value.id);
    await refreshVersions();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busy.value = false;
  }
}

function canEditComment(comment: TaskCommentDto) {
  return comment.author.id === auth.user?.id || auth.isSuperAdmin;
}

function startEdit(comment: TaskCommentDto) {
  editingId.value = comment.id;
  editBody.value = comment.body;
}

async function saveEdit(comment: TaskCommentDto) {
  busy.value = true;
  try {
    await tasksApi.updateComment(taskId.value, comment.id, editBody.value.trim());
    editingId.value = null;
    await refreshComments();
    await refreshVersions();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busy.value = false;
  }
}

async function removeComment(comment: TaskCommentDto) {
  busy.value = true;
  try {
    await tasksApi.removeComment(taskId.value, comment.id);
    await refreshComments();
    await refreshVersions();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    busy.value = false;
  }
}

watch(taskId, loadTask);
onMounted(loadTask);
</script>

<template>
  <div class="mb-4">
    <BaseButton variant="secondary" size="sm" @click="router.push({ name: 'tasks' })">
      {{ t('tasksBack') }}
    </BaseButton>
  </div>

  <FormAlert v-if="error" :message="error" />

  <p v-if="loading" class="text-sm text-muted">{{ t('tasksLoading') }}</p>

  <div v-else-if="task">
    <PageHeader :title="task.title" :description="task.companyName">
      <template #actions>
        <BaseButton :loading="busy" @click="toggleComplete">
          {{ task.completedAt ? t('tasksReopen') : t('tasksComplete') }}
        </BaseButton>
      </template>
    </PageHeader>

    <div class="mb-6 grid gap-3 sm:grid-cols-3">
      <div class="surface-card p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">{{ t('tasksPriority') }}</p>
        <p class="mt-1 font-semibold text-ink">{{ task.priority }}</p>
      </div>
      <div class="surface-card p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">{{ t('tasksDue') }}</p>
        <p class="mt-1 font-semibold text-ink">{{ task.dueDate || '—' }}</p>
      </div>
      <div class="surface-card p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">{{ t('usersStatus') }}</p>
        <p class="mt-1 font-semibold text-ink">
          {{ task.completedAt ? t('tasksDone') : t('tasksOpen') }}
        </p>
      </div>
    </div>

    <p v-if="task.description" class="mb-6 whitespace-pre-wrap text-sm leading-relaxed text-muted">
      {{ task.description }}
    </p>

    <div class="mb-4 flex gap-2">
      <BaseButton size="sm" :variant="tab === 'comments' ? 'primary' : 'secondary'" @click="tab = 'comments'">
        {{ t('taskComments') }}
      </BaseButton>
      <BaseButton size="sm" :variant="tab === 'versions' ? 'primary' : 'secondary'" @click="tab = 'versions'">
        {{ t('taskVersions') }}
      </BaseButton>
    </div>

    <section v-if="tab === 'comments'" class="space-y-4">
      <form class="surface-card grid gap-3 p-4 sm:p-5" novalidate @submit.prevent="commentForm.handleSubmit">
        <FormAlert :message="commentForm.formError.value" />
        <BaseTextarea
          v-model="commentForm.values.body"
          :label="t('taskCommentBody')"
          :error="commentForm.errors.value.body"
        />
        <BaseButton type="submit" class="w-full sm:w-auto" :loading="commentForm.submitting.value">
          {{ t('taskCommentAdd') }}
        </BaseButton>
      </form>

      <p v-if="commentsLoading" class="text-sm text-muted">{{ t('tasksLoading') }}</p>
      <p v-else-if="!comments.length" class="text-sm text-muted">{{ t('taskCommentsEmpty') }}</p>

      <ul v-else class="space-y-3">
        <li v-for="comment in comments" :key="comment.id" class="surface-card p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-semibold text-ink">
              {{ comment.author.firstName }} {{ comment.author.lastName }}
            </p>
            <p class="text-xs text-muted">{{ new Date(comment.createdAt).toLocaleString() }}</p>
          </div>

          <template v-if="editingId === comment.id">
            <BaseTextarea v-model="editBody" class="mt-3" :label="t('taskCommentBody')" />
            <div class="mt-3 flex gap-2">
              <BaseButton size="sm" :loading="busy" @click="saveEdit(comment)">{{ t('profileSave') }}</BaseButton>
              <BaseButton size="sm" variant="secondary" @click="editingId = null">{{ t('tasksClose') }}</BaseButton>
            </div>
          </template>
          <p v-else class="mt-2 whitespace-pre-wrap text-sm text-muted">{{ comment.body }}</p>

          <div v-if="canEditComment(comment) && editingId !== comment.id" class="mt-3 flex gap-2">
            <BaseButton size="sm" variant="secondary" @click="startEdit(comment)">{{ t('taskCommentEdit') }}</BaseButton>
            <BaseButton size="sm" variant="danger" :loading="busy" @click="removeComment(comment)">
              {{ t('taskCommentDelete') }}
            </BaseButton>
          </div>
        </li>
      </ul>

      <div v-if="commentsHasMore" class="flex justify-center">
        <BaseButton variant="secondary" :loading="commentsLoadingMore" @click="loadMoreComments()">
          {{ t('loadMore') }}
        </BaseButton>
      </div>
    </section>

    <section v-else class="space-y-3">
      <p v-if="versionsLoading" class="text-sm text-muted">{{ t('tasksLoading') }}</p>
      <p v-else-if="!versions.length" class="text-sm text-muted">{{ t('taskVersionsEmpty') }}</p>
      <ul v-else class="space-y-2">
        <li
          v-for="row in versions"
          :key="row.id"
          class="surface-card flex flex-wrap items-center justify-between gap-2 p-4"
        >
          <div>
            <p class="font-semibold text-ink">{{ activityLabel(row) }}</p>
            <p class="text-xs text-muted">{{ row.actor.firstName }} {{ row.actor.lastName }}</p>
          </div>
          <p class="text-xs text-muted">{{ new Date(row.createdAt).toLocaleString() }}</p>
        </li>
      </ul>
      <div v-if="versionsHasMore" class="flex justify-center">
        <BaseButton variant="secondary" :loading="versionsLoadingMore" @click="loadMoreVersions()">
          {{ t('loadMore') }}
        </BaseButton>
      </div>
    </section>
  </div>
</template>
