import { catalogSchema, type Catalog } from '../content/schema';
import { readStored, writeStored } from '../lib/storage';

export type CatalogState =
  | { status: 'loading' }
  | { status: 'ready'; catalog: Catalog }
  | { status: 'error'; error: Error };

const STORAGE_KEY = 'catalog';

/**
 * Holds the content catalog. Starts from the copy saved in the browser (so the app shows content
 * at once and offline), then fetches the current catalog and replaces it when the version changed.
 */
export function createCatalogStore(fetchCatalog: () => Promise<unknown>, now: () => number = Date.now) {
  const saved = readStored(STORAGE_KEY, catalogSchema);
  let state: CatalogState = saved ? { status: 'ready', catalog: saved } : { status: 'loading' };
  let loading = false;
  let refreshing: Promise<void> | undefined;
  let refreshedAt = -Infinity;
  const listeners = new Set<() => void>();

  const set = (next: CatalogState) => {
    state = next;
    listeners.forEach((l) => l());
  };

  const fetchAndKeep = async () => {
    const catalog = catalogSchema.parse(await fetchCatalog());
    writeStored(STORAGE_KEY, catalog);
    if (state.status !== 'ready' || state.catalog.version !== catalog.version) set({ status: 'ready', catalog });
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Fetches the catalog once per page load; call again after an error to retry. */
    async load() {
      if (loading) return;
      loading = true;
      if (state.status === 'error') set({ status: 'loading' });
      try {
        await fetchAndKeep();
      } catch (err) {
        // With a saved copy, keep showing it; without one, show the error.
        if (state.status !== 'ready') set({ status: 'error', error: err instanceof Error ? err : new Error(String(err)) });
        loading = false;
      }
    },
    /**
     * Fetches the catalog again, e.g. when a page asks for an item published after the app was
     * opened. At most once every 15 seconds, so missing items can't make pages fetch in a loop;
     * failures keep the current catalog.
     */
    refresh(): Promise<void> {
      if (refreshing) return refreshing;
      if (now() - refreshedAt < REFRESH_INTERVAL_MS) return Promise.resolve();
      refreshedAt = now();
      refreshing = fetchAndKeep()
        .catch(() => undefined)
        .finally(() => {
          refreshing = undefined;
        });
      return refreshing;
    },
  };
}

const REFRESH_INTERVAL_MS = 15_000;

export type CatalogStore = ReturnType<typeof createCatalogStore>;

export const contentUrl = (path: string) => `${import.meta.env.BASE_URL}content/${path}`;

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

export const catalogStore = createCatalogStore(() => fetchJson(contentUrl('catalog.json')));
