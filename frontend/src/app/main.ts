import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { useLocaleStore } from '@/i18n/locale.store';
import { createAppRouter } from '@/router';
import { onSessionExpired } from '@/shared/api/http';
import { useThemeStore } from '@/shared/theme/theme.store';
import '@/styles/main.css';
import App from './App.vue';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
useLocaleStore();
useThemeStore();
app.use(createAppRouter());

onSessionExpired(() => {
  // A full page load, so no store keeps the previous user's data.
  if (useAuthStore().isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    location.assign(`/login?redirect=${redirect}`);
  }
});

app.mount('#app');
