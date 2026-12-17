<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  label: string;
  error?: string;
  options: { value: string; label: string }[];
}>();

const model = defineModel<string>({ required: true });
const id = useId();
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-semibold text-ink">{{ label }}</label>
    <select
      :id="id"
      v-model="model"
      :aria-invalid="!!error"
      class="w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm transition focus-ring"
      :class="error ? 'border-red-400' : 'border-line hover:border-slate-300'"
    >
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>
    <p v-if="error" class="mt-1.5 text-sm text-danger">{{ error }}</p>
  </div>
</template>
