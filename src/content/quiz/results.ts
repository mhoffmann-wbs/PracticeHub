import { isAnswerable, isScorable, type Answer, type ItemQuestion, type QuizItem, type QuizKey } from './model.ts';
import { isAnswered, normalizeText, scoreQuiz, type QuizResult } from './scoring.ts';

// Results of a timed quiz for the instructor: every student's latest attempt scored again from
// the stored answers with the key (so scores computed in the browser can't be faked), and how
// the batch answered each question.

export interface StoredAttempt {
  id: string;
  uid: string;
  answers: Record<string, unknown>;
  /** The score the student's browser computed. */
  points: number;
  submittedAt: number;
}

export interface StudentResult {
  uid: string;
  attemptId: string;
  submittedAt: number;
  attempts: number;
  result: QuizResult;
  /** The stored score differs from the re-scored one (the quiz changed, or it was tampered with). */
  adjusted: boolean;
}

export interface QuestionStats {
  answered: number;
  correct: number;
  /** Single and multiple choice: how often each option was chosen. */
  options?: Record<string, number>;
  /** Typed answers (text, numbers, word clouds, scales): the most frequent ones. */
  values?: Record<string, number>;
  /** Ranking: each item's average position (1 = first). */
  positions?: Record<string, number>;
}

export interface QuizResults {
  students: StudentResult[];
  questions: Record<string, QuestionStats>;
}

/** How many typed answers per question the distribution keeps. */
export const TOP_VALUES = 10;

export const asAnswer = (value: unknown): Answer => {
  if (typeof value === 'string' || typeof value === 'number' || value === null) return value;
  if (Array.isArray(value) && value.every((v) => typeof v === 'string')) return value as string[];
  return null;
};

export function rescoreAttempts(item: QuizItem, key: QuizKey, attempts: readonly StoredAttempt[]): QuizResults {
  const byStudent = new Map<string, StoredAttempt[]>();
  for (const a of attempts) byStudent.set(a.uid, [...(byStudent.get(a.uid) ?? []), a]);

  const students: StudentResult[] = [...byStudent.entries()].map(([uid, list]) => {
    const latest = list.reduce((a, b) => (b.submittedAt > a.submittedAt ? b : a));
    const answers = Object.fromEntries(Object.entries(latest.answers).map(([id, v]) => [id, asAnswer(v)]));
    const result = scoreQuiz(item, key, answers);
    return { uid, attemptId: latest.id, submittedAt: latest.submittedAt, attempts: list.length, result, adjusted: Math.abs(result.points - latest.points) > 1e-6 };
  });

  const questions: Record<string, QuestionStats> = {};
  for (const q of item.questions.filter(isAnswerable)) {
    questions[q.id] = questionStats(
      q,
      // Answers to options that were replaced since don't count in the statistics either.
      students
        .filter((s) => !s.result.results[q.id]?.outdated)
        .map((s) => ({
          answer: asAnswer(byStudent.get(s.uid)!.find((a) => a.id === s.attemptId)!.answers[q.id]),
          correct: s.result.results[q.id]?.correct ?? false,
        })),
    );
  }

  return { students: students.sort((a, b) => a.uid.localeCompare(b.uid)), questions };
}

/**
 * Word-cloud entries count together when they differ only in case, spacing or a plural "s"
 * ("Cluster", "clusters ").
 */
export function foldWord(text: string): string {
  const word = normalizeText(text);
  return /[^s]s$/.test(word) && !/(us|is)$/.test(word) && word.length > 3 ? word.slice(0, -1) : word;
}

/** How a group answered one question; `top` limits how many typed answers are kept. */
export function questionStats(q: ItemQuestion, entries: readonly { answer: Answer; correct: boolean }[], top = TOP_VALUES): QuestionStats {
  const stats: QuestionStats = { answered: 0, correct: 0 };
  const counts = new Map<string, number>();
  const count = (value: string) => counts.set(value, (counts.get(value) ?? 0) + 1);
  const positions = new Map<string, number>();
  for (const { answer, correct } of entries) {
    if (!isAnswered(q, answer)) continue;
    stats.answered++;
    if (isScorable(q) && correct) stats.correct++;
    if (q.type === 'single' || q.type === 'multi') (Array.isArray(answer) ? answer : [String(answer)]).forEach(count);
    else if (q.type === 'wordcloud') new Set((Array.isArray(answer) ? answer : [String(answer)]).map(foldWord)).forEach(count);
    else if (q.type === 'text') count(normalizeText(String(answer)));
    else if (q.type === 'number' || q.type === 'scale') count(String(answer));
    else if (q.type === 'rank' && Array.isArray(answer)) answer.forEach((id, i) => positions.set(id, (positions.get(id) ?? 0) + i + 1));
  }
  if (q.type === 'single' || q.type === 'multi') stats.options = Object.fromEntries(q.options.map((o) => [o.id, counts.get(o.id) ?? 0]));
  else if (counts.size) {
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, top);
    stats.values = Object.fromEntries(sorted);
  }
  if (q.type === 'rank' && stats.answered) stats.positions = Object.fromEntries(q.items.map((i) => [i.id, Math.round(((positions.get(i.id) ?? 0) / stats.answered) * 100) / 100]));
  return stats;
}
