import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Catalog, CatalogEntry } from '../content/schema';
import { catalogStore } from './store';
import { useFreshEntry } from './useCatalog';

const entry = { key: 'quiz:new', type: 'quiz', id: 'new' } as CatalogEntry;
const catalog = (version: string, entries: CatalogEntry[] = []): Catalog => ({ version, defaultLanguage: 'en', courses: [], topics: [], sets: [], datasets: [], badges: [], deleted: [], entries });

describe('useFreshEntry', () => {
  afterEach(() => vi.restoreAllMocks());

  it('finds entries in the catalog without fetching', () => {
    const refresh = vi.spyOn(catalogStore, 'refresh');
    const { result } = renderHook(() => useFreshEntry(catalog('v1', [entry]), 'quiz:new'));
    expect(result.current).toEqual({ status: 'found', entry });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('fetches the catalog again before calling an entry missing', async () => {
    let done: () => void = () => undefined;
    const refresh = vi.spyOn(catalogStore, 'refresh').mockImplementation(() => new Promise<void>((resolve) => (done = resolve)));
    const { result } = renderHook(() => useFreshEntry(catalog('v1'), 'quiz:gone'));
    expect(result.current).toEqual({ status: 'checking' });
    await act(async () => done());
    await waitFor(() => expect(result.current).toEqual({ status: 'missing' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('finds the entry once a newer catalog has it', () => {
    vi.spyOn(catalogStore, 'refresh').mockResolvedValue();
    const { result, rerender } = renderHook(({ c }) => useFreshEntry(c, 'quiz:new'), { initialProps: { c: catalog('v1') } });
    expect(result.current.status).toBe('checking');
    rerender({ c: catalog('v2', [entry]) });
    expect(result.current).toEqual({ status: 'found', entry });
  });
});
