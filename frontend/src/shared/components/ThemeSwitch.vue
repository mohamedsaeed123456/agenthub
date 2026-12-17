<script setup lang="ts">
import { useI18n } from '@/i18n/useI18n';
import { useThemeStore } from '@/shared/theme/theme.store';

withDefaults(
  defineProps<{
    tone?: 'light' | 'dark';
  }>(),
  { tone: 'light' },
);

const { t } = useI18n();
const theme = useThemeStore();
</script>

<template>
  <button
    type="button"
    class="inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm transition focus-ring"
    :class="
      tone === 'dark'
        ? 'bg-white/10 text-white hover:bg-white/15'
        : 'border border-line bg-surface text-ink shadow-sm hover:bg-mist'
    "
    :aria-label="theme.isDark ? t('themeToLight') : t('themeToDark')"
    :title="theme.isDark ? t('themeToLight') : t('themeToDark')"
    @click="theme.toggle()"
  >
    <!-- sun -->
    <svg v-if="theme.isDark" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        d="M10 3.5a.75.75 0 0 1 .75.75v1.25a.75.75 0 0 1-1.5 0V4.25A.75.75 0 0 1 10 3.5Zm0 9.25a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Zm6.75-2.75a.75.75 0 0 1-.75.75h-1.25a.75.75 0 0 1 0-1.5H16a.75.75 0 0 1 .75.75ZM5.25 10A.75.75 0 0 1 4.5 9.25H3.25a.75.75 0 0 1 0-1.5H4.5A.75.75 0 0 1 5.25 10Zm9.89 4.39a.75.75 0 0 1 0 1.06l-.88.88a.75.75 0 1 1-1.06-1.06l.88-.88a.75.75 0 0 1 1.06 0ZM6.8 5.27a.75.75 0 0 1 0 1.06l-.88.88A.75.75 0 0 1 4.86 6.15l.88-.88a.75.75 0 0 1 1.06 0Zm8.34-1.06a.75.75 0 0 1 0 1.06l-.88.88a.75.75 0 1 1-1.06-1.06l.88-.88a.75.75 0 0 1 1.06 0ZM6.8 13.73a.75.75 0 0 1 0 1.06l-.88.88a.75.75 0 1 1-1.06-1.06l.88-.88a.75.75 0 0 1 1.06 0ZM10 14.5a.75.75 0 0 1 .75.75v1.25a.75.75 0 0 1-1.5 0V15.25A.75.75 0 0 1 10 14.5Z"
      />
    </svg>
    <!-- moon -->
    <svg v-else class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fill-rule="evenodd"
        d="M7.455 2.184a.75.75 0 0 1-.14 1.047 6.5 6.5 0 1 0 8.454 8.454.75.75 0 0 1 1.188.887A8 8 0 1 1 6.408 2.044a.75.75 0 0 1 1.047.14Z"
        clip-rule="evenodd"
      />
    </svg>
  </button>
</template>
