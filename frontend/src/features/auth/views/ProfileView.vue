<script setup lang="ts">
import { changePasswordSchema, updateProfileSchema, type SessionDto } from '@/shared/contracts';
import { onMounted, ref } from 'vue';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useForm } from '@/shared/composables/useForm';
import { toMessage } from '@/shared/utils/errors';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../stores/auth.store';

const { t, locale } = useI18n();
const auth = useAuthStore();

const profileSaved = ref(false);
const profile = useForm(
  updateProfileSchema,
  { firstName: auth.user?.firstName ?? '', lastName: auth.user?.lastName ?? '' },
  (input) => auth.updateProfile(input),
);

async function saveProfile() {
  profileSaved.value = false;
  profileSaved.value = await profile.handleSubmit();
}

const passwordSaved = ref(false);
const password = useForm(changePasswordSchema, { currentPassword: '', newPassword: '' }, (input) =>
  authApi.changePassword(input),
);

async function changePassword() {
  passwordSaved.value = false;
  if (!(await password.handleSubmit())) return;
  password.reset();
  passwordSaved.value = true;
  await loadSessions();
}

const sessions = ref<SessionDto[]>([]);
const sessionsLoading = ref(true);
const sessionsError = ref<string | null>(null);

async function loadSessions() {
  sessionsError.value = null;
  try {
    sessions.value = await authApi.sessions();
  } catch (error) {
    sessionsError.value = toMessage(error);
  } finally {
    sessionsLoading.value = false;
  }
}

async function revoke(id: string) {
  try {
    await authApi.revokeSession(id);
    await loadSessions();
  } catch (error) {
    sessionsError.value = toMessage(error);
  }
}

async function logoutAll() {
  try {
    await auth.logoutAll();
    location.assign('/login');
  } catch (error) {
    sessionsError.value = toMessage(error);
  }
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString(locale.value === 'ar' ? 'ar' : 'en');

onMounted(loadSessions);
</script>

<template>
  <PageHeader :title="t('profileTitle')" :description="t('profileDesc')" />

  <div class="space-y-4 sm:space-y-5">
    <section class="surface-card p-4 sm:p-6">
      <h2 class="mb-4 font-display text-lg font-semibold">{{ t('profileDetails') }}</h2>
      <form class="max-w-md space-y-4" novalidate @submit.prevent="saveProfile">
        <FormAlert :message="profile.formError.value" />
        <FormAlert :message="profileSaved ? t('profileSaved') : null" tone="success" />
        <BaseInput
          v-model="profile.values.firstName"
          :label="t('authFirstName')"
          :error="profile.errors.value.firstName"
        />
        <BaseInput
          v-model="profile.values.lastName"
          :label="t('authLastName')"
          :error="profile.errors.value.lastName"
        />
        <BaseButton type="submit" class="w-full sm:w-auto" :loading="profile.submitting.value">
          {{ t('profileSave') }}
        </BaseButton>
      </form>
    </section>

    <section class="surface-card p-4 sm:p-6">
      <h2 class="mb-4 font-display text-lg font-semibold">{{ t('profilePassword') }}</h2>
      <form class="max-w-md space-y-4" novalidate @submit.prevent="changePassword">
        <FormAlert :message="password.formError.value" />
        <FormAlert
          :message="passwordSaved ? t('profilePasswordSaved') : null"
          tone="success"
        />
        <BaseInput
          v-model="password.values.currentPassword"
          :label="t('profileCurrentPassword')"
          type="password"
          autocomplete="current-password"
          :error="password.errors.value.currentPassword"
        />
        <BaseInput
          v-model="password.values.newPassword"
          :label="t('profileNewPassword')"
          type="password"
          autocomplete="new-password"
          :hint="t('authPasswordHint')"
          :error="password.errors.value.newPassword"
        />
        <BaseButton type="submit" class="w-full sm:w-auto" :loading="password.submitting.value">
          {{ t('profilePassword') }}
        </BaseButton>
      </form>
    </section>

    <section class="surface-card p-4 sm:p-6">
      <h2 class="mb-4 font-display text-lg font-semibold">{{ t('profileDevices') }}</h2>
      <FormAlert :message="sessionsError" />
      <p v-if="sessionsLoading" class="text-sm text-muted">{{ t('profileLoading') }}</p>
      <p v-else-if="!sessions.length && !sessionsError" class="text-sm text-muted">
        {{ t('profileNoSessions') }}
      </p>
      <ul v-else class="divide-y divide-line">
        <li
          v-for="session in sessions"
          :key="session.id"
          class="flex flex-col gap-3 py-3 text-sm sm:flex-row sm:items-center sm:gap-4"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">
              {{ session.userAgent ?? t('profileUnknownDevice') }}
            </p>
            <p class="text-muted">
              {{ session.ip }} · {{ formatDate(session.lastUsedAt) }}
            </p>
          </div>
          <span v-if="session.current" class="font-medium text-success">
            {{ t('profileThisDevice') }}
          </span>
          <BaseButton
            v-else
            variant="secondary"
            size="sm"
            class="w-full sm:w-auto"
            @click="revoke(session.id)"
          >
            {{ t('profileSignOut') }}
          </BaseButton>
        </li>
      </ul>
      <BaseButton variant="danger" class="mt-4 w-full sm:w-auto" @click="logoutAll">
        {{ t('profileSignOutEverywhere') }}
      </BaseButton>
    </section>
  </div>
</template>
