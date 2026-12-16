<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { CompanyDto } from '@/shared/contracts';
import { createCompanySchema } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import BaseTextarea from '@/shared/components/BaseTextarea.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { companiesApi } from '../api/companies.api';

const { t } = useI18n();
const companies = ref<CompanyDto[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const showForm = ref(false);

const form = useForm(
  createCompanySchema,
  { name: '', description: '', website: '' },
  async (input) => {
    await companiesApi.create(input);
    showForm.value = false;
    form.reset();
    await load();
  },
);

async function load() {
  error.value = null;
  try {
    companies.value = await companiesApi.list();
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <PageHeader :title="t('companiesTitle')" :description="t('companiesDesc')">
    <template #actions>
      <BaseButton class="w-full sm:w-auto" @click="showForm = !showForm">
        {{ showForm ? t('companiesClose') : t('companiesNew') }}
      </BaseButton>
    </template>
  </PageHeader>

  <FormAlert :message="error" />

  <form
    v-if="showForm"
    class="surface-card mb-6 grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
    novalidate
    @submit.prevent="form.handleSubmit"
  >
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
    <div class="sm:col-span-2">
      <BaseButton type="submit" class="w-full sm:w-auto" :loading="form.submitting.value">
        {{ t('companiesCreate') }}
      </BaseButton>
    </div>
  </form>

  <p v-if="loading" class="text-sm text-muted">{{ t('companiesLoading') }}</p>

  <EmptyState
    v-else-if="!companies.length"
    :title="t('companiesEmptyTitle')"
    :description="t('companiesEmptyDesc')"
  >
    <template #actions>
      <BaseButton @click="showForm = true">{{ t('companiesCreate') }}</BaseButton>
    </template>
  </EmptyState>

  <div v-else class="grid gap-3 sm:grid-cols-2 sm:gap-4">
    <RouterLink
      v-for="company in companies"
      :key="company.id"
      :to="`/companies/${company.id}`"
      class="surface-card surface-card-hover block p-4 sm:p-5"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="font-display text-lg font-semibold text-ink">{{ company.name }}</h2>
          <p class="mt-1 line-clamp-2 text-sm text-muted">
            {{ company.description || t('companiesNoDesc') }}
          </p>
        </div>
        <span
          class="shrink-0 rounded-full bg-mist-2 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-muted"
        >
          {{ company.myRole ?? 'VIEW' }}
        </span>
      </div>
      <div class="mt-4 flex items-center justify-between text-xs text-muted">
        <span>{{ t('companiesMembers', { count: company.memberCount }) }}</span>
        <span v-if="company.archivedAt" class="text-accent">{{ t('companiesArchived') }}</span>
        <span v-else class="text-brand">{{ t('companiesOpen') }}</span>
      </div>
    </RouterLink>
  </div>
</template>
