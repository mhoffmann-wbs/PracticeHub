import type { Issue } from './issues.ts';
import { contentKey, type CatalogEntry } from './schema.ts';

/**
 * `translationOf` must name another item of the same type in another language that isn't a
 * translation itself (one original, translations point at it), and one per language.
 */
export function translationIssues(items: readonly { entry: CatalogEntry; file: string }[], others: readonly CatalogEntry[] = []): Issue[] {
  const issues: Issue[] = [];
  const all = [...items.map((i) => i.entry), ...others.filter((o) => !items.some((i) => i.entry.key === o.key))];
  const byKey = new Map(all.map((e) => [e.key, e]));
  for (const { entry, file } of items) {
    if (!entry.translationOf) continue;
    const original = byKey.get(contentKey(entry.type, entry.translationOf));
    const problem = !original
      ? `translationOf: no ${entry.type} with id "${entry.translationOf}"`
      : original.translationOf
        ? `translationOf: "${original.id}" is a translation itself; point at its original "${original.translationOf}"`
        : original.lang === entry.lang
          ? `translationOf: "${original.id}" is in the same language (${entry.lang})`
          : all.some((e) => e !== entry && e.type === entry.type && e.translationOf === entry.translationOf && e.lang === entry.lang)
            ? `translationOf: "${entry.translationOf}" has another ${entry.lang} translation`
            : undefined;
    if (problem) issues.push({ severity: 'error', file, message: problem });
  }
  return issues;
}
