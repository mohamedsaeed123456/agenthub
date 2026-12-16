<script setup lang="ts">
defineProps<{ message: string | null; tone?: 'error' | 'success' }>();
</script>

<template>
  <p
    v-if="message"
    :role="tone === 'success' ? 'status' : 'alert'"
    class="rounded-xl px-3.5 py-2.5 text-sm font-medium"
    :class="
      tone === 'success'
        ? 'border border-emerald-200 bg-emerald-50 text-success'
        : 'border border-red-200 bg-red-50 text-danger'
    "
  >
    {{ message }}
  </p>
</template>
