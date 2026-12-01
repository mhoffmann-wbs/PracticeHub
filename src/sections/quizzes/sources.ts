import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { contentUrl, fetchJson } from '../../catalog/store';
import { quizKeySchema, type Quiz } from '../../content/quiz/model';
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
