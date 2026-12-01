import { beforeEach, describe, expect, it } from 'vitest';
import type { Catalog } from '../content/schema';
import { createCatalogStore } from './store';

const catalog = (version: string): Catalog => ({ version, defaultLanguage: 'en', courses: [], topics: [], entries: [] });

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

  it('rejects invalid catalogs', async () => {
    const store = createCatalogStore(async () => ({ version: 1 }));
    await store.load();
    expect(store.getState().status).toBe('error');
  });
});
