<script setup lang="ts">
import { loginSchema } from '@/shared/contracts';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import { useForm } from '@/shared/composables/useForm';
import { safeRedirect } from '@/shared/utils/redirect';
import { useAuthStore } from '../stores/auth.store';

const { t } = useI18n();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const { values, errors, formError, submitting, handleSubmit } = useForm(
  loginSchema,
  { email: '', password: '' },
  async (input) => {
    await auth.login(input);
    await router.replace(safeRedirect(route.query.redirect));
  },
);
</script>

<template>
  <div class="mb-6">
    <p class="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
      {{ t('authWelcome') }}
    </p>
    <h1 class="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
      {{ t('authSignIn') }}
    </h1>
    <p class="mt-2 text-sm text-muted">{{ t('authSignInHint') }}</p>
  </div>

  <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
    <FormAlert :message="formError" />
    <BaseInput
      v-model="values.email"
      :label="t('authEmail')"
      type="email"
      autocomplete="email"
      placeholder="you@company.com"
      :error="errors.email"
    />
    <BaseInput
      v-model="values.password"
      :label="t('authPassword')"
      type="password"
      autocomplete="current-password"
      :error="errors.password"
    />
    <BaseButton type="submit" class="w-full" :loading="submitting">
      {{ t('authSignIn') }}
    </BaseButton>
  </form>

  <p class="mt-6 text-center text-sm text-muted">
    {{ t('authNoAccount') }}
    <RouterLink to="/register" class="font-semibold text-brand hover:text-brand-deep">
      {{ t('authCreateOne') }}
    </RouterLink>
  </p>
</template>
