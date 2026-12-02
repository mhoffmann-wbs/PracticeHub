import type { TFunction } from 'i18next';
import { isAnswerable, type QuizItem } from '../../content/quiz/model';
import type { QuizResults } from '../../content/quiz/results';
import type { CsvCell } from '../../lib/csv';

/** Re-scored quiz results as CSV rows: one per student (latest attempt), points per question. */
/** `isGuest` adds a column marking guests (step 17). */
export function quizResultsCsv(item: QuizItem, results: QuizResults, nameOf: (uid: string) => string, t: TFunction, isGuest?: (uid: string) => boolean): CsvCell[][] {
  const questions = item.questions.filter(isAnswerable);
  const header = [t('account.displayName'), ...(isGuest ? [t('guest.column')] : []), t('results.attempts'), t('results.submittedAt'), t('results.score'), t('live.maxScore'), '%', ...questions.map((q, i) => `Q${i + 1} ${q.title}`)];
  const rows = [...results.students]
    .sort((a, b) => nameOf(a.uid).localeCompare(nameOf(b.uid)))
    .map((s) => [
      nameOf(s.uid),
      ...(isGuest ? [isGuest(s.uid) ? t('guest.yes') : ''] : []),
      s.attempts,
      new Date(s.submittedAt).toISOString().slice(0, 16).replace('T', ' '),
      s.result.points,
      s.result.maxPoints,
      s.result.percent,
      ...questions.map((q) => s.result.results[q.id]?.points ?? ''),
    ]);
  return [header, ...rows];
}
