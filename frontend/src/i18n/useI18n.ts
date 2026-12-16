import { storeToRefs } from 'pinia';
import { useLocaleStore } from './locale.store';

export function useI18n() {
  const store = useLocaleStore();
  const { locale, isRtl } = storeToRefs(store);
  return {
    locale,
    isRtl,
    t: store.t,
    setLocale: store.setLocale,
    toggleLocale: store.toggle,
  };
}
