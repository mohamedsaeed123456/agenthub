<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import AuthLayout from '@/layouts/AuthLayout.vue';
import DashboardLayout from '@/layouts/DashboardLayout.vue';

const route = useRoute();
const auth = useAuthStore();

const layout = computed(() => {
  if (route.meta.requiresAuth || (route.name === 'not-found' && auth.isAuthenticated)) {
    return DashboardLayout;
  }
  return AuthLayout;
});
</script>

<template>
  <!-- Nothing renders until the first navigation resolves, so no layout flashes. -->
  <component :is="layout" v-if="route.matched.length">
    <RouterView />
  </component>
</template>
