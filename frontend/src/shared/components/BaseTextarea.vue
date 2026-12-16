<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  label: string;
  error?: string;
  rows?: number;
  placeholder?: string;
}>();

const model = defineModel<string>({ required: true });
const id = useId();
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-semibold text-ink">{{ label }}</label>
    <textarea
      :id="id"
      v-model="model"
      :rows="rows ?? 3"
      :placeholder="placeholder"
      :aria-invalid="!!error"
      class="w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm transition placeholder:text-slate-400 focus-ring"
      :class="error ? 'border-red-400' : 'border-line hover:border-slate-300'"
    />
    <p v-if="error" class="mt-1.5 text-sm text-danger">{{ error }}</p>
  </div>
</template>
