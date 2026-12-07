import { beforeEach, describe, expect, it } from 'vitest';
import type { Catalog } from '../content/schema';
import { createCatalogStore } from './store';

const catalog = (version: string): Catalog => ({ version, defaultLanguage: 'en', courses: [], topics: [], sets: [], datasets: [], badges: [], deleted: [], entries: [] });

describe('catalog store', () => {
  beforeEach(() => localStorage.clear());

  it('loads, validates and saves the catalog for the next visit', async () => {
    const store = createCatalogStore(async () => catalog('v1'));
    expect(store.getState().status).toBe('loading');
    await store.load();
    expect(store.getState()).toEqual({ status: 'ready', catalog: catalog('v1') });
    expect(createCatalogStore(() => new Promise(() => {})).getState()).toEqual({ status: 'ready', catalog: catalog('v1') });
  });

  it('keeps the saved copy when fetching fails, and reports errors without one', async () => {
    const failing = createCatalogStore(async () => {
      throw new Error('offline');
    });
    await failing.load();
    expect(failing.getState()).toMatchObject({ status: 'error', error: new Error('offline') });

    await createCatalogStore(async () => catalog('v1')).load();
    const offline = createCatalogStore(async () => {
      throw new Error('offline');
    });
    await offline.load();
    expect(offline.getState()).toEqual({ status: 'ready', catalog: catalog('v1') });
  });

  it('fetches again on refresh (also right after loading), at most every 15 seconds', async () => {
    let version = 'v1';
    let fetches = 0;
    let time = 0;
    const store = createCatalogStore(
      async () => {
        fetches++;
        return catalog(version);
      },
      () => time,
    );
    await store.load();
    version = 'v2';
    await Promise.all([store.refresh(), store.refresh()]);
    expect(fetches).toBe(2);
    expect(store.getState()).toEqual({ status: 'ready', catalog: catalog('v2') });
    time = 10_000;
    await store.refresh();
    expect(fetches).toBe(2);
    time = 16_000;
    await store.refresh();
    expect(fetches).toBe(3);
  });

  it('rejects invalid catalogs', async () => {
    const store = createCatalogStore(async () => ({ version: 1 }));
    await store.load();
    expect(store.getState().status).toBe('error');
  });
});
