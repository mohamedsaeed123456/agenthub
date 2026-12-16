<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg';
    showWordmark?: boolean;
    inverted?: boolean;
  }>(),
  { size: 'md', showWordmark: true, inverted: false },
);

const box = { sm: 'h-8 w-8 text-sm', md: 'h-10 w-10 text-base', lg: 'h-12 w-12 text-lg' };
const word = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' };
</script>

<template>
  <div class="inline-flex items-center gap-3" :class="inverted ? 'text-white' : 'text-ink'">
    <span
      class="inline-flex items-center justify-center rounded-xl font-display font-bold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
      :class="[
        box[size],
        inverted
          ? 'bg-gradient-to-br from-brand-bright to-brand-deep'
          : 'bg-gradient-to-br from-brand to-brand-deep',
      ]"
      aria-hidden="true"
    >
      M
    </span>
    <span v-if="showWordmark" class="font-display font-semibold tracking-tight" :class="word[size]">
      Meridian
    </span>
  </div>
</template>
