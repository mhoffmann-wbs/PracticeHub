import { describe, expect, it } from 'vitest';
import type { CatalogEntry } from '../content/schema';
import { groupTranslations, versionsOf } from './translations';

const entry = (id: string, lang: 'en' | 'de', translationOf?: string): CatalogEntry => ({
  key: `quiz:${id}`,
  type: 'quiz',
  id,
  title: id,
  courses: [],
  topics: [],
  lang,
  visibility: 'public',
  excerpt: '',
  translationOf,
});

const en = entry('t1', 'en');
const de = entry('t1-de', 'de', 't1');
const solo = entry('solo', 'de');

describe('groupTranslations', () => {
  it('shows a group once, in the UI language, with both languages', () => {
    expect(groupTranslations([en, solo, de], 'de')).toEqual([
      { entry: de, langs: ['en', 'de'] },
      { entry: solo, langs: ['de'] },
    ]);
    expect(groupTranslations([de, en], 'en')).toEqual([{ entry: en, langs: ['en', 'de'] }]);
  });

  it('falls back to the original when the UI language is missing', () => {
    const fr = { ...entry('t1-x', 'de', 't1') };
    expect(groupTranslations([fr, en], 'fr')[0]!.entry).toBe(en);
  });

  it('shows what is left when a filter removed the other versions', () => {
    expect(groupTranslations([de], 'en')).toEqual([{ entry: de, langs: ['de'] }]);
  });
});

describe('versionsOf', () => {
  it('finds the versions from the original and from a translation', () => {
    expect(versionsOf([de, solo, en], en)).toEqual([en, de]);
    expect(versionsOf([de, solo, en], de)).toEqual([en, de]);
    expect(versionsOf([de, solo, en], solo)).toEqual([solo]);
  });
});
