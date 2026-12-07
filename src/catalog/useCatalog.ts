import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import type { Catalog, CatalogEntry } from '../content/schema';
import { itemPath } from '../content/schema';
import { catalogStore, contentUrl, fetchJson, type CatalogState } from './store';

export function useCatalog(): CatalogState & { retry: () => void } {
  const state = useSyncExternalStore(catalogStore.subscribe, catalogStore.getState);
  useEffect(() => void catalogStore.load(), []);
  const retry = useCallback(() => void catalogStore.load(), []);
  return { ...state, retry };
}

export type FreshEntry = { status: 'found'; entry: CatalogEntry } | { status: 'checking' } | { status: 'missing' };

/**
 * The catalog entry with this content key. The catalog is fetched once per page load, so an item
 * published since then is missing: before calling it missing, the catalog is fetched again.
 */
export function useFreshEntry(catalog: Catalog, key: string | undefined): FreshEntry {
  const entry = key ? catalog.entries.find((e) => e.key === key) : undefined;
  const check = `${key}@${catalog.version}`;
  const [checked, setChecked] = useState<string>();
  useEffect(() => {
    if (entry || !key || checked === check) return;
    let cancelled = false;
    void catalogStore.refresh().then(() => !cancelled && setChecked(check));
    return () => {
      cancelled = true;
    };
  }, [entry, key, check, checked]);
  if (entry) return { status: 'found', entry };
  return key && checked !== check ? { status: 'checking' } : { status: 'missing' };
}

export interface Vocabulary {
  courseName: (id: string) => string;
  topicName: (id: string) => string;
  courses: { id: string; name: string }[];
  topics: { id: string; name: string; courses: string[] }[];
  sets: { id: string; name: string }[];
  setName: (id: string) => string;
}

/** Course and topic names in the current UI language (unknown ids fall back to the id). */
export function useVocabulary(catalog: Catalog): Vocabulary {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'de' ? 'de' : 'en';
  return useMemo(() => {
    const courses = catalog.courses.map((c) => ({ id: c.id, name: c.name[lang] }));
    // Topics and sets alphabetically, for every list and drop-down that offers them.
    const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, lang);
    const topics = catalog.topics.map((t) => ({ id: t.id, name: t.name[lang], courses: t.courses })).sort(byName);
    const courseNames = new Map(courses.map((c) => [c.id, c.name]));
    const topicNames = new Map(topics.map((t) => [t.id, t.name]));
    const sets = catalog.sets.map((st) => ({ id: st.id, name: st.name[lang] })).sort(byName);
    const setNames = new Map(sets.map((st) => [st.id, st.name]));
    return {
      courses,
      topics,
      sets,
      setName: (id) => setNames.get(id) ?? id,
      courseName: (id) => courseNames.get(id) ?? id,
      topicName: (id) => topicNames.get(id) ?? id,
    };
  }, [catalog, lang]);
}

export type ItemState<T> = { status: 'loading' } | { status: 'ready'; item: T } | { status: 'error'; error: Error };

/** Loads content/<type>/<id>.json for a catalog entry, validated with `schema`. */
export function useContentItem<T>(catalog: Catalog, entry: CatalogEntry, schema: z.ZodType<T>): ItemState<T> & { retry: () => void } {
  const [state, setState] = useState<{ key: string; value: ItemState<T> } | undefined>();
  const [attempt, setAttempt] = useState(0);
  const url = `${contentUrl(itemPath(entry.type, entry.id))}?v=${catalog.version}`;

  useEffect(() => {
    let cancelled = false;
    fetchJson(url)
      .then((json) => schema.parse(json))
      .then(
        (item) => !cancelled && setState({ key: url, value: { status: 'ready', item } }),
        (err: unknown) => !cancelled && setState({ key: url, value: { status: 'error', error: err instanceof Error ? err : new Error(String(err)) } }),
      );
    return () => {
      cancelled = true;
    };
  }, [url, schema, attempt]);

  const current: ItemState<T> = state?.key === url ? state.value : { status: 'loading' };
  return { ...current, retry: () => setAttempt((n) => n + 1) };
}
