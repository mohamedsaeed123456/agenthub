<script setup lang="ts">
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    value: string;
    label?: string;
    multiline?: boolean;
  }>(),
  { multiline: false },
);

const copied = ref(false);

async function copy() {
  try {
    await navigator.clipboard.writeText(props.value);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    copied.value = false;
  }
}
</script>

<template>
  <div>
    <div v-if="label" class="mb-1.5 flex items-center justify-between gap-2">
      <p class="text-xs font-bold uppercase tracking-wide text-muted">{{ label }}</p>
      <button
        type="button"
        class="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink shadow-sm transition hover:bg-mist"
        @click="copy"
      >
        {{ copied ? '✓' : '⧉' }}
      </button>
    </div>
    <div class="flex items-start gap-2">
      <pre
        v-if="multiline"
        class="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-lg bg-ink px-3 py-2.5 text-[11px] leading-relaxed text-brand-bright"
        dir="ltr"
      >{{ value }}</pre>
      <code
        v-else
        class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-xs text-brand-bright"
        dir="ltr"
      >
        {{ value }}
      </code>
      <button
        v-if="!label"
        type="button"
        class="shrink-0 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink shadow-sm transition hover:bg-mist"
        @click="copy"
      >
        {{ copied ? '✓' : '⧉' }}
      </button>
    </div>
  </div>
</template>
