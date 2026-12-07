import MiniSearch from 'minisearch';
import type { Catalog, CatalogEntry } from '../content/schema';

export interface CatalogFilter {
  type?: string;
  course?: string;
  topic?: string;
  lang?: string;
  set?: string;
}

export const FILTER_KEYS = ['type', 'set', 'course', 'topic', 'lang'] as const;

export function matchesFilter(entry: CatalogEntry, filter: CatalogFilter): boolean {
  return (
    (!filter.type || entry.type === filter.type) &&
    (!filter.course || entry.courses.includes(filter.course)) &&
    (!filter.topic || entry.topics.includes(filter.topic)) &&
    (!filter.lang || entry.lang === filter.lang) &&
    (!filter.set || entry.set === filter.set)
  );
}

/**
 * Full-text search over the given entries: title, description, course and topic names (in both
 * languages, so a German query finds English tags and vice versa) and the excerpt.
 * Prefix and light fuzzy matching, so "panda" finds "pandas" and small typos still match.
 */
export function createSearch(catalog: Catalog, entries: readonly CatalogEntry[]) {
  const names = new Map<string, string>(
    [...catalog.courses, ...catalog.topics].map((v) => [v.id, `${v.name.en} ${v.name.de}`]),
  );
  const index = new MiniSearch<CatalogEntry & { tags: string }>({
    idField: 'key',
    fields: ['title', 'description', 'tags', 'excerpt'],
    searchOptions: { boost: { title: 3, tags: 2, description: 2 }, prefix: true, fuzzy: 0.2, combineWith: 'AND' },
  });
  index.addAll(entries.map((e) => ({ ...e, tags: [...e.courses, ...e.topics].map((id) => names.get(id) ?? id).join(' ') })));
  const byKey = new Map(entries.map((e) => [e.key, e]));

  /** Entries matching `query`, best first; all entries (in their given order) for an empty query. */
  return (query: string): CatalogEntry[] => {
    if (!query.trim()) return [...entries];
    return index.search(query).flatMap((hit) => byKey.get(String(hit.id)) ?? []);
  };
}

/**
 * Entries grouped by set, sets in the given order (alphabetical in the vocabulary), entries by
 * their order in the set, then title; entries without a set come last (`set` undefined).
 */
export function groupBySet<T extends { entry: CatalogEntry }>(items: readonly T[], setOrder: readonly string[]): { set?: string; items: T[] }[] {
  const rank = (set: string | undefined) => (set === undefined ? Infinity : setOrder.indexOf(set) === -1 ? setOrder.length : setOrder.indexOf(set));
  const groups = new Map<string | undefined, T[]>();
  for (const item of items) groups.set(item.entry.set, [...(groups.get(item.entry.set) ?? []), item]);
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || (a ?? '').localeCompare(b ?? ''))
    .map(([set, list]) => ({ set, items: list.sort((a, b) => (a.entry.order ?? Infinity) - (b.entry.order ?? Infinity) || a.entry.title.localeCompare(b.entry.title)) }));
}

/** Pinned first, then by set (items without one last), then by `order`, then by title. */
export function compareEntries(a: CatalogEntry, b: CatalogEntry): number {
  return (
    Number(b.pinned ?? false) - Number(a.pinned ?? false) ||
    (a.set ?? '\uffff').localeCompare(b.set ?? '\uffff') ||
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    a.title.localeCompare(b.title)
  );
}
