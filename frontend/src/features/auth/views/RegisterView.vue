<script setup lang="ts">
import { registerSchema } from '@/shared/contracts';
import { useRouter } from 'vue-router';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import BaseInput from '@/shared/components/BaseInput.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import { useForm } from '@/shared/composables/useForm';
import { useAuthStore } from '../stores/auth.store';

const { t } = useI18n();
const auth = useAuthStore();
const router = useRouter();

const { values, errors, formError, submitting, handleSubmit } = useForm(
  registerSchema,
  { firstName: '', lastName: '', email: '', password: '' },
  async (input) => {
    await auth.register(input);
    await router.replace({ name: 'dashboard' });
  },
);
</script>

<template>
  <div class="mb-6">
    <p class="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
      {{ t('authGetStarted') }}
    </p>
    <h1 class="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
      {{ t('authCreateAccount') }}
    </h1>
    <p class="mt-2 text-sm text-muted">{{ t('authCreateHint') }}</p>
  </div>

  <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
    <FormAlert :message="formError" />
    <div class="grid gap-4 sm:grid-cols-2">
      <BaseInput
        v-model="values.firstName"
        :label="t('authFirstName')"
        autocomplete="given-name"
        :error="errors.firstName"
      />
      <BaseInput
        v-model="values.lastName"
        :label="t('authLastName')"
        autocomplete="family-name"
        :error="errors.lastName"
      />
    </div>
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
      autocomplete="new-password"
      :hint="t('authPasswordHint')"
      :error="errors.password"
    />
    <BaseButton type="submit" class="w-full" :loading="submitting">
      {{ t('authCreateAccount') }}
    </BaseButton>
  </form>

  <p class="mt-6 text-center text-sm text-muted">
    {{ t('authHaveAccount') }}
    <RouterLink to="/login" class="font-semibold text-brand hover:text-brand-deep">
      {{ t('authSignIn') }}
    </RouterLink>
  </p>
</template>
