import { LANGUAGES, type ContentLanguage } from '../content/frontMatter';
import type { CatalogEntry } from '../content/schema';

// Items in several languages: translations name their original with `translationOf`; lists show
// the group as one card in the UI language, with a flag per language.

export interface TranslatedEntry {
  /** The version to show: the one in the UI language, else the original, else the first. */
  entry: CatalogEntry;
  /** Languages of the group's versions, in LANGUAGES order. */
  langs: ContentLanguage[];
}

const groupKey = (e: CatalogEntry) => `${e.type}:${e.translationOf ?? e.id}`;

const pick = (versions: readonly CatalogEntry[], lang: string) =>
  versions.find((e) => e.lang === lang) ?? versions.find((e) => !e.translationOf) ?? versions[0]!;

/** Merges translations into one entry each, keeping the order of each group's first version. */
export function groupTranslations(entries: readonly CatalogEntry[], lang: string): TranslatedEntry[] {
  const groups = new Map<string, CatalogEntry[]>();
  for (const e of entries) {
    const key = groupKey(e);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.values()].map((versions) => ({
    entry: pick(versions, lang),
    langs: LANGUAGES.filter((l) => versions.some((v) => v.lang === l)),
  }));
}

/** All versions of `entry` (itself included), in LANGUAGES order. */
export function versionsOf(entries: readonly CatalogEntry[], entry: CatalogEntry): CatalogEntry[] {
  const key = groupKey(entry);
  return entries.filter((e) => groupKey(e) === key).sort((a, b) => LANGUAGES.indexOf(a.lang) - LANGUAGES.indexOf(b.lang));
}
