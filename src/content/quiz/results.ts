import { isAnswerable, isScorable, type Answer, type QuizItem, type QuizKey } from './model.ts';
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
}

export interface QuizResults {
  students: StudentResult[];
  questions: Record<string, QuestionStats>;
}

/** How many typed answers per question the distribution keeps. */
export const TOP_VALUES = 10;

const asAnswer = (value: unknown): Answer => {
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
    const stats: QuestionStats = { answered: 0, correct: 0 };
    const counts = new Map<string, number>();
    const count = (value: string) => counts.set(value, (counts.get(value) ?? 0) + 1);
    for (const s of students) {
      const answer = asAnswer(byStudent.get(s.uid)!.find((a) => a.id === s.attemptId)!.answers[q.id]);
      if (!isAnswered(q, answer)) continue;
      stats.answered++;
      if (isScorable(q) && s.result.results[q.id]?.correct) stats.correct++;
      if (q.type === 'single' || q.type === 'multi') (Array.isArray(answer) ? answer : [String(answer)]).forEach(count);
      else if (q.type === 'wordcloud') new Set((Array.isArray(answer) ? answer : [String(answer)]).map(normalizeText)).forEach(count);
      else if (q.type === 'text') count(normalizeText(String(answer)));
      else if (q.type === 'number' || q.type === 'scale') count(String(answer));
    }
    if (q.type === 'single' || q.type === 'multi') stats.options = Object.fromEntries(q.options.map((o) => [o.id, counts.get(o.id) ?? 0]));
    else if (counts.size) {
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, TOP_VALUES);
      stats.values = Object.fromEntries(top);
    }
    questions[q.id] = stats;
  }

  return { students: students.sort((a, b) => a.uid.localeCompare(b.uid)), questions };
}
