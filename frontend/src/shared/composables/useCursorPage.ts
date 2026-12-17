import { ref, type Ref } from 'vue';
import type { CursorPage } from '@/shared/contracts';

type Loader<T> = (cursor: string | undefined) => Promise<CursorPage<T>>;

export function useCursorPage<T>(loader: Loader<T>) {
  const items: Ref<T[]> = ref([]);
  const nextCursor = ref<string | null>(null);
  const hasMore = ref(false);
  const loading = ref(false);
  const loadingMore = ref(false);
  const error = ref<string | null>(null);

  async function refresh() {
    loading.value = true;
    error.value = null;
    try {
      const page = await loader(undefined);
      items.value = page.items;
      nextCursor.value = page.nextCursor;
      hasMore.value = page.hasMore;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function loadMore() {
    if (!hasMore.value || !nextCursor.value || loadingMore.value) return;
    loadingMore.value = true;
    error.value = null;
    try {
      const page = await loader(nextCursor.value);
      items.value = [...items.value, ...page.items];
      nextCursor.value = page.nextCursor;
      hasMore.value = page.hasMore;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      throw e;
    } finally {
      loadingMore.value = false;
    }
  }

  return { items, nextCursor, hasMore, loading, loadingMore, error, refresh, loadMore };
}
