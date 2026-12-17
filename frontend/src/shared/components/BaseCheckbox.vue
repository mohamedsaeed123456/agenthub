<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  label: string;
  hint?: string;
}>();

const model = defineModel<boolean>({ required: true });
const id = useId();
</script>

<template>
  <label
    :for="id"
    class="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm shadow-sm transition hover:border-brand/40"
    :class="model ? 'border-brand/50 bg-brand/5' : ''"
  >
    <input
      :id="id"
      v-model="model"
      type="checkbox"
      class="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-brand focus-ring"
    />
    <span class="min-w-0">
      <span class="block font-semibold text-ink">{{ label }}</span>
      <span v-if="hint" class="block text-xs text-muted">{{ hint }}</span>
    </span>
  </label>
</template>
