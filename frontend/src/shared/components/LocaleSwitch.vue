<script setup lang="ts">
import { useI18n } from '@/i18n/useI18n';

withDefaults(
  defineProps<{
    tone?: 'light' | 'dark';
  }>(),
  { tone: 'light' },
);

const { locale, setLocale, t } = useI18n();
</script>

<template>
  <div
    class="inline-flex rounded-xl p-1 text-xs font-semibold"
    :class="tone === 'dark' ? 'bg-white/10' : 'border border-line bg-surface shadow-sm'"
    role="group"
    :aria-label="t('language')"
  >
    <button
      type="button"
      class="rounded-lg px-2.5 py-1.5 transition"
      :class="
        locale === 'en'
          ? tone === 'dark'
            ? 'bg-white/15 text-white'
            : 'bg-brand text-white'
          : tone === 'dark'
            ? 'text-slate-300 hover:text-white'
            : 'text-muted hover:text-ink'
      "
      @click="setLocale('en')"
    >
      EN
    </button>
    <button
      type="button"
      class="rounded-lg px-2.5 py-1.5 transition"
      :class="
        locale === 'ar'
          ? tone === 'dark'
            ? 'bg-white/15 text-white'
            : 'bg-brand text-white'
          : tone === 'dark'
            ? 'text-slate-300 hover:text-white'
            : 'text-muted hover:text-ink'
      "
      @click="setLocale('ar')"
    >
      ع
    </button>
  </div>
</template>
