<script setup lang="ts">
import { useI18n } from '@/i18n/useI18n';

const { t } = useI18n();
</script>

<template>
  <div class="mx-auto max-w-md py-16 text-center">
    <div
      class="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-deep font-display text-xl font-bold text-white"
    >
      M
    </div>
    <h1 class="font-display text-2xl font-semibold text-ink">{{ t('notFoundTitle') }}</h1>
    <p class="mt-2 text-sm text-muted">{{ t('notFoundDesc') }}</p>
    <RouterLink
      to="/"
      class="mt-6 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
    >
      {{ t('notFoundHome') }}
    </RouterLink>
  </div>
</template>
