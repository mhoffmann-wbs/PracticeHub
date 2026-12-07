import { describe, expect, it } from 'vitest';
import type { Catalog, CatalogEntry } from '../content/schema';
import { compareEntries, createSearch, groupBySet, matchesFilter } from './search';

const entry = (over: Partial<CatalogEntry>): CatalogEntry => ({
  key: `material:${over.id}`,
  type: 'material',
  id: 'x',
  title: 'X',
  courses: ['data-science'],
  topics: [],
  lang: 'en',
  visibility: 'public',
  excerpt: '',
  ...over,
});

const catalog: Catalog = {
  version: '1',
  defaultLanguage: 'en',
  courses: [{ id: 'data-science', name: { en: 'Data Science', de: 'Data Science' } }],
  topics: [{ id: 'statistics', name: { en: 'Statistics', de: 'Statistik' }, courses: ['data-science'] }],
  datasets: [],
  sets: [],
  badges: [],
  deleted: [],
  entries: [],
};

const lab = entry({ id: 'lab', title: 'StatLab101', topics: ['statistics'], excerpt: 'distributions and hypothesis testing' });
const pandas = entry({ id: 'pandas', title: 'Pandas cheat sheet', lang: 'de', courses: ['data-analytics'] });

describe('createSearch', () => {
  const search = createSearch(catalog, [lab, pandas]);

  it('finds by title prefix, excerpt words and tag names in either language', () => {
    expect(search('panda').map((e) => e.id)).toEqual(['pandas']);
    expect(search('hypothesis').map((e) => e.id)).toEqual(['lab']);
    expect(search('Statistik').map((e) => e.id)).toEqual(['lab']);
  });

  it('tolerates small typos and returns everything for an empty query', () => {
    expect(search('hypotesis').map((e) => e.id)).toEqual(['lab']);
    expect(search('  ').map((e) => e.id)).toEqual(['lab', 'pandas']);
  });
});

describe('matchesFilter and compareEntries', () => {
  it('filters by course, topic, type and language', () => {
    expect(matchesFilter(lab, { topic: 'statistics', course: 'data-science' })).toBe(true);
    expect(matchesFilter(pandas, { course: 'data-science' })).toBe(false);
    expect(matchesFilter(pandas, { lang: 'de', type: 'material' })).toBe(true);
  });

  it('sorts pinned first, then by order, then by title', () => {
    const items = [entry({ id: 'c', title: 'C' }), entry({ id: 'b', title: 'B', order: 2 }), entry({ id: 'a', title: 'A', order: 5 }), entry({ id: 'p', title: 'Z', pinned: true })];
    expect(items.sort(compareEntries).map((e) => e.id)).toEqual(['p', 'b', 'a', 'c']);
  });

  it('groups by set in the given order, entries by order then title, without a set last', () => {
    const items = [entry({ id: 'x', title: 'X' }), entry({ id: 'b2', title: 'B2', set: 'b', order: 2 }), entry({ id: 'a', title: 'A', set: 'a' }), entry({ id: 'b1', title: 'Z', set: 'b', order: 1 })];
    const groups = groupBySet(items.map((e) => ({ entry: e })), ['b', 'a']);
    expect(groups.map((g) => [g.set, g.items.map((i) => i.entry.id)])).toEqual([
      ['b', ['b1', 'b2']],
      ['a', ['a']],
      [undefined, ['x']],
    ]);
  });
});
