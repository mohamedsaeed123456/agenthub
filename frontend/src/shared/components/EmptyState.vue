<script setup lang="ts">
defineProps<{
  title: string;
  description: string;
}>();
</script>

<template>
  <div class="surface-card flex flex-col items-center px-6 py-14 text-center">
    <div
      class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-2 font-display text-lg font-bold text-brand"
    >
      M
    </div>
    <h2 class="font-display text-lg font-semibold text-ink">{{ title }}</h2>
    <p class="mt-2 max-w-md text-sm text-muted">{{ description }}</p>
    <div v-if="$slots.actions" class="mt-5">
      <slot name="actions" />
    </div>
  </div>
</template>
