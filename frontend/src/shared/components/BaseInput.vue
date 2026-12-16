<script setup lang="ts">
import { ref, useId } from 'vue';

const props = defineProps<{
  label: string;
  type?: string;
  error?: string;
  autocomplete?: string;
  hint?: string;
  placeholder?: string;
}>();

const model = defineModel<string>({ required: true });
const id = useId();
const showPassword = ref(false);
const isPassword = () => (props.type ?? 'text') === 'password';
const inputType = () => (isPassword() && showPassword.value ? 'text' : (props.type ?? 'text'));
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-semibold text-ink">{{ label }}</label>
    <div class="relative">
      <input
        :id="id"
        v-model="model"
        :type="inputType()"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :aria-invalid="!!error"
        :aria-describedby="error || hint ? `${id}-note` : undefined"
        class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm transition placeholder:text-slate-400 focus-ring"
        :class="[
          error ? 'border-red-400' : 'border-line hover:border-slate-300',
          isPassword() ? 'pe-12' : '',
        ]"
      />
      <button
        v-if="isPassword()"
        type="button"
        class="absolute inset-y-0 end-0 px-3 text-xs font-semibold text-muted hover:text-ink"
        @click="showPassword = !showPassword"
      >
        {{ showPassword ? 'Hide' : 'Show' }}
      </button>
    </div>
    <p
      v-if="error || hint"
      :id="`${id}-note`"
      class="mt-1.5 text-sm"
      :class="error ? 'text-danger' : 'text-muted'"
    >
      {{ error ?? hint }}
    </p>
  </div>
</template>
