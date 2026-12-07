import { describe, expect, it } from 'vitest';
import type { Assignment } from '../data/assignmentModel';
import { primaryAssignment } from '../data/assignmentModel';
import type { Catalog, CatalogEntry } from '../content/schema';
import { batchAccess, findEntry, visibleEntries } from './access';

const entry = (id: string, lang: 'en' | 'de', translationOf?: string): CatalogEntry => ({
  key: `quiz:${id}`,
  type: 'quiz',
  id,
  title: id,
  courses: [],
  topics: [],
  lang,
  visibility: 'hidden',
  excerpt: '',
  translationOf,
});

const en = entry('q', 'en');
const de = entry('q-de', 'de', 'q');
const other = entry('other', 'en');
const catalog = { entries: [en, de, other] } as unknown as Catalog;
const share = (contentKey: string): Assignment => ({ id: 'a', batchId: 'b', contentKey, dueAt: null, createdBy: 'i', kind: 'share' });

describe('sharing language versions (step 38)', () => {
  it('a share of the original or of a translation makes every version visible', () => {
    expect(visibleEntries(catalog, batchAccess([share(en.key)]))).toEqual([en, de]);
    expect(visibleEntries(catalog, batchAccess([share(de.key)]))).toEqual([en, de]);
    expect(findEntry(catalog, batchAccess([share(de.key)]), 'quiz', 'q')).toEqual({ status: 'found', entry: en });
    expect(findEntry(catalog, batchAccess([share(de.key)]), 'quiz', 'other')).toEqual({ status: 'notShared' });
  });

  it('finds the assignment of any version', () => {
    expect(primaryAssignment([share(en.key)], [en.key, de.key], 0)?.contentKey).toBe(en.key);
    expect(primaryAssignment([share(en.key)], de.key, 0)).toBeUndefined();
  });
});
