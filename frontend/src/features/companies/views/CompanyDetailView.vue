<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CompanyDto, CompanyMemberDto } from '@/shared/contracts';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { toMessage } from '@/shared/utils/errors';
import { companiesApi } from '../api/companies.api';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const id = computed(() => String(route.params.id));
const company = ref<CompanyDto | null>(null);
const members = ref<CompanyMemberDto[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const archiving = ref(false);

async function load() {
  error.value = null;
  try {
    const [c, m] = await Promise.all([
      companiesApi.get(id.value),
      companiesApi.members(id.value),
    ]);
    company.value = c;
    members.value = m;
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
}

async function toggleArchive() {
  if (!company.value) return;
  archiving.value = true;
  try {
    company.value = await companiesApi.update(company.value.id, {
      archived: !company.value.archivedAt,
    });
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    archiving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div v-if="loading" class="text-sm text-muted">{{ t('companiesLoading') }}</div>
  <template v-else-if="company">
    <PageHeader
      :title="company.name"
      :description="company.description || t('companiesNoDesc')"
    >
      <template #actions>
        <BaseButton class="w-full sm:w-auto" variant="secondary" @click="router.push('/companies')">
          {{ t('companiesBack') }}
        </BaseButton>
        <BaseButton
          v-if="company.myRole === 'OWNER' || company.myRole === 'ADMIN'"
          class="w-full sm:w-auto"
          variant="secondary"
          :loading="archiving"
          @click="toggleArchive"
        >
          {{ company.archivedAt ? t('companiesRestore') : t('companiesArchive') }}
        </BaseButton>
      </template>
    </PageHeader>

    <FormAlert :message="error" />

    <div class="grid gap-3 sm:gap-4 lg:grid-cols-3">
      <section class="surface-card p-4 sm:p-5 lg:col-span-1">
        <h2 class="font-display text-base font-semibold">{{ t('companiesDetails') }}</h2>
        <dl class="mt-4 space-y-3 text-sm">
          <div>
            <dt class="text-muted">{{ t('companiesWebsite') }}</dt>
            <dd class="mt-0.5 break-all font-medium">
              <a
                v-if="company.website"
                :href="company.website"
                class="text-brand hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                {{ company.website }}
              </a>
              <span v-else>—</span>
            </dd>
          </div>
          <div>
            <dt class="text-muted">{{ t('companiesYourRole') }}</dt>
            <dd class="mt-0.5 font-medium">{{ company.myRole ?? '—' }}</dd>
          </div>
          <div>
            <dt class="text-muted">{{ t('companiesStatus') }}</dt>
            <dd class="mt-0.5 font-medium">
              {{ company.archivedAt ? t('companiesArchived') : t('companiesActive') }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="surface-card p-4 sm:p-5 lg:col-span-2">
        <div class="mb-4 flex items-center justify-between gap-3">
          <h2 class="font-display text-base font-semibold">{{ t('companiesMembersTitle') }}</h2>
          <span class="text-xs text-muted">{{ t('companiesPeople', { count: members.length }) }}</span>
        </div>
        <ul class="divide-y divide-line">
          <li
            v-for="member in members"
            :key="member.userId"
            class="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <div class="min-w-0">
              <p class="truncate font-semibold">
                {{ member.firstName }} {{ member.lastName }}
              </p>
              <p class="truncate text-muted">{{ member.email }}</p>
            </div>
            <span
              class="shrink-0 rounded-full bg-mist-2 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-muted"
            >
              {{ member.role }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </template>
  <FormAlert v-else :message="error ?? t('companiesNotFound')" />
</template>
