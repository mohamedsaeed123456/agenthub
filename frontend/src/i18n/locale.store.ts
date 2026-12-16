import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { messages, type Locale, type MessageKey } from './messages';

const STORAGE_KEY = 'meridian.locale';

function readInitial(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'ar' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

function applyDocument(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}

export const useLocaleStore = defineStore('locale', () => {
  const locale = ref<Locale>(readInitial());
  applyDocument(locale.value);

  const isRtl = computed(() => locale.value === 'ar');

  function setLocale(next: Locale) {
    locale.value = next;
    localStorage.setItem(STORAGE_KEY, next);
    applyDocument(next);
  }

  function toggle() {
    setLocale(locale.value === 'en' ? 'ar' : 'en');
  }

  function t(key: MessageKey, vars?: Record<string, string | number>) {
    let text: string = messages[locale.value][key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  }

  watch(locale, (value) => applyDocument(value));

  return { locale, isRtl, setLocale, toggle, t };
});
