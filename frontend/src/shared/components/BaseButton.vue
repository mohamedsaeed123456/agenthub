<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit';
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
    loading?: boolean;
    disabled?: boolean;
  }>(),
  { type: 'button', variant: 'primary', size: 'md', disabled: false },
);

const styles = {
  primary:
    'bg-brand text-white shadow-sm hover:bg-brand-deep active:translate-y-px disabled:hover:bg-brand',
  secondary:
    'border border-line bg-surface text-ink shadow-sm hover:bg-mist active:translate-y-px',
  ghost: 'text-muted hover:bg-mist-2 hover:text-ink',
  danger:
    'border border-red-200 bg-surface text-danger hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/40',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
};
</script>

<template>
  <button
    :type="type"
    :disabled="loading || disabled"
    :aria-busy="loading"
    class="inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 focus-ring disabled:cursor-not-allowed disabled:opacity-60"
    :class="[styles[variant], sizes[size]]"
  >
    <span
      v-if="loading"
      class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
      aria-hidden="true"
    />
    <slot />
  </button>
</template>
