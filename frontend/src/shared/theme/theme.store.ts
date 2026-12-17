import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'meridian.theme';

function readInitial(): ThemeMode {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document.documentElement.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', mode === 'dark' ? '#0b1220' : '#f3f6f9');
}

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(readInitial());
  applyTheme(mode.value);

  const isDark = computed(() => mode.value === 'dark');

  function setMode(next: ThemeMode) {
    mode.value = next;
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  }

  function toggle() {
    setMode(mode.value === 'dark' ? 'light' : 'dark');
  }

  watch(mode, (value) => applyTheme(value));

  return { mode, isDark, setMode, toggle };
});
