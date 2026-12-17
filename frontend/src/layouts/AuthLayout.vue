<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/useI18n';
import BrandLogo from '@/shared/components/BrandLogo.vue';
import LocaleSwitch from '@/shared/components/LocaleSwitch.vue';
import ThemeSwitch from '@/shared/components/ThemeSwitch.vue';

const { t } = useI18n();

const heroLines = computed(() => t('authHeroTitle').split('\n'));
</script>

<template>
  <div class="relative min-h-screen overflow-hidden bg-mist">
    <div
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(20,184,166,0.16),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(245,158,11,0.12),_transparent_45%)]"
    />
    <div
      class="pointer-events-none absolute -start-24 top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl"
    />
    <div
      class="pointer-events-none absolute -end-16 bottom-10 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
    />

    <div class="absolute end-4 top-4 z-10 flex items-center gap-2 sm:end-6 sm:top-6">
      <ThemeSwitch />
      <LocaleSwitch />
    </div>

    <div class="relative mx-auto grid min-h-screen max-w-6xl lg:grid-cols-2">
      <aside class="hidden flex-col justify-between p-8 text-white lg:flex lg:p-12">
        <div
          class="flex h-full flex-col justify-between overflow-hidden rounded-[2rem] bg-shell p-8 shadow-2xl shadow-black/30 lg:p-10"
        >
          <BrandLogo inverted />
          <div>
            <p class="font-display text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
              <template v-for="(line, i) in heroLines" :key="i">
                {{ line }}<br v-if="i < heroLines.length - 1" />
              </template>
            </p>
            <p class="mt-5 max-w-md text-base leading-relaxed text-slate-300">
              {{ t('authHeroBody') }}
            </p>
          </div>
          <div class="grid grid-cols-3 gap-3 text-sm">
            <div class="rounded-2xl bg-white/5 px-3 py-3 backdrop-blur sm:px-4">
              <p class="font-display text-base font-semibold text-brand-bright sm:text-lg">
                {{ t('authPillTasks') }}
              </p>
              <p class="mt-1 text-xs text-slate-400 sm:text-sm">{{ t('authPillTasksHint') }}</p>
            </div>
            <div class="rounded-2xl bg-white/5 px-3 py-3 backdrop-blur sm:px-4">
              <p class="font-display text-base font-semibold text-brand-bright sm:text-lg">
                {{ t('authPillTeams') }}
              </p>
              <p class="mt-1 text-xs text-slate-400 sm:text-sm">{{ t('authPillTeamsHint') }}</p>
            </div>
            <div class="rounded-2xl bg-white/5 px-3 py-3 backdrop-blur sm:px-4">
              <p class="font-display text-base font-semibold text-brand-bright sm:text-lg">
                {{ t('authPillReady') }}
              </p>
              <p class="mt-1 text-xs text-slate-400 sm:text-sm">{{ t('authPillReadyHint') }}</p>
            </div>
          </div>
        </div>
      </aside>

      <main class="flex items-center justify-center px-4 py-16 sm:px-8 sm:py-10">
        <div class="w-full max-w-md">
          <div class="mb-8 flex justify-center lg:hidden">
            <BrandLogo />
          </div>
          <div class="surface-card p-5 sm:p-8">
            <slot />
          </div>
        </div>
      </main>
    </div>
  </div>
</template>
