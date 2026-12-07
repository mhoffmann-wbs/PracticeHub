import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { contentUrl, fetchJson } from '../../catalog/store';
import { versionsOf } from '../../catalog/translations';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { quizKeySchema, type Quiz, type QuizKey } from '../../content/quiz/model';
import { withOtherAccepts } from '../../content/quiz/translation';
import { parseQuiz } from '../../content/quiz/parse';
import { serializeQuiz } from '../../content/quiz/serialize';
import { splitQuiz } from '../../content/quiz/split';
import type { Issue } from '../../content/issues';
import type { LoadedQuiz } from './player/session';

/** Loads the answer key of a repo quiz (only when answers are checked). */
export function catalogKeyLoader(id: string, version: string) {
  let pending: Promise<ReturnType<typeof quizKeySchema.parse>> | undefined;
  return () => (pending ??= fetchJson(`${contentUrl(`quiz/${id}.key.json`)}?v=${version}`).then((json) => quizKeySchema.parse(json)));
}

/**
 * The answer key of a repo quiz played in any of its languages (step 38): versions share their
 * ids, and text questions accept the answers of every version. A version whose key fails to load
 * only loses its text answers.
 */
export function groupKeyLoader(catalog: Catalog, entry: CatalogEntry) {
  const own = catalogKeyLoader(entry.id, catalog.version);
  const others = versionsOf(catalog.entries, entry)
    .filter((e) => e.key !== entry.key)
    .map((e) => catalogKeyLoader(e.id, catalog.version));
  let pending: Promise<QuizKey> | undefined;
  return () =>
    (pending ??= Promise.all([own(), ...others.map((load) => load().catch(() => undefined))]).then(([key, ...rest]) =>
      withOtherAccepts(key, rest.filter((k) => k !== undefined)),
    ));
}

/** A quiz from Markdown source (own quizzes, shared links), ready to play. */
export function loadFromSource(source: string, contentKey: string, kind: LoadedQuiz['kind']): { quiz?: LoadedQuiz; parsed?: Quiz; issues: Issue[] } {
  const { quiz, issues } = parseQuiz(source, 'quiz.md');
  if (!quiz) return { issues };
  const { item, key } = splitQuiz(quiz, quiz.meta.lang ?? 'en');
  return { quiz: { contentKey, kind, item, loadKey: async () => key }, parsed: quiz, issues };
}

/** Share links carry the whole quiz, compressed, in the URL. Longer quizzes are better shared as a file. */
export const SHARE_LINK_LIMIT = 6000;

export function shareData(source: string): string {
  return compressToEncodedURIComponent(source);
}

export function shareLink(source: string): string {
  return `${location.origin}${location.pathname}#/quizzes/shared/${shareData(source)}`;
}

export function sourceFromShare(data: string): string | undefined {
  return decompressFromEncodedURIComponent(data) || undefined;
}

export function downloadQuiz(quiz: Quiz) {
  const url = URL.createObjectURL(new Blob([serializeQuiz(quiz)], { type: 'text/markdown' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${quiz.meta.id || 'quiz'}.md` });
  a.click();
  URL.revokeObjectURL(url);
}

/** Short stable id for a shared quiz (to remember an unfinished attempt). */
export function shareId(data: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    h ^= data.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
