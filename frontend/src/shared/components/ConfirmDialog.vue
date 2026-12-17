<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import BaseButton from './BaseButton.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    loading?: boolean;
  }>(),
  {
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    danger: false,
    loading: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

function onKey(e: KeyboardEvent) {
  if (!props.open) return;
  if (e.key === 'Escape' && !props.loading) emit('cancel');
}

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
    >
      <button
        type="button"
        class="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
        :disabled="loading"
        aria-label="Close"
        @click="emit('cancel')"
      />
      <div class="relative w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6">
        <h2 class="font-display text-lg font-semibold text-ink">{{ title }}</h2>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ message }}</p>
        <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <BaseButton
            variant="secondary"
            class="w-full sm:w-auto"
            :disabled="loading"
            @click="emit('cancel')"
          >
            {{ cancelLabel }}
          </BaseButton>
          <BaseButton
            class="w-full sm:w-auto"
            :variant="danger ? 'danger' : 'primary'"
            :loading="loading"
            @click="emit('confirm')"
          >
            {{ confirmLabel }}
          </BaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
