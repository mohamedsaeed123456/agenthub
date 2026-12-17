<script setup lang="ts" generic="T extends { id: string }">
defineProps<{
  columns: { key: string; label: string; class?: string }[];
  rows: T[];
  emptyTitle?: string;
  emptyDesc?: string;
}>();
</script>

<template>
  <div class="surface-card overflow-x-auto">
    <table class="w-full min-w-[40rem] text-start text-sm">
      <thead class="border-b border-line bg-mist/80 text-xs uppercase tracking-wide text-muted">
        <tr>
          <th v-for="col in columns" :key="col.key" class="px-4 py-3 font-semibold" :class="col.class">
            {{ col.label }}
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line">
        <tr v-for="row in rows" :key="row.id" class="align-middle hover:bg-mist/40">
          <slot name="row" :row="row" />
        </tr>
      </tbody>
    </table>
  </div>
</template>
