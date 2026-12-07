import { isAnswerable, isScorable, type Answer, type ItemQuestion, type KeyEntry, type QuizItem, type QuizKey } from './model.ts';

export interface QuestionResult {
  answered: boolean;
  scorable: boolean;
  /** Only for scorable questions. */
  correct?: boolean;
  points: number;
  maxPoints: number;
  /**
   * The answer names options the question no longer has (they were replaced after it was given):
   * the question doesn't count for this answer, neither its points nor its maximum.
   */
  outdated?: boolean;
}

/** Case-, space- and accent-insensitive comparison form of a typed answer. */
export function normalizeText(text: string): string {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
}

export function isAnswered(q: ItemQuestion, answer: Answer | undefined): boolean {
  if (!isAnswerable(q) || answer === undefined || answer === null) return false;
  if (typeof answer === 'string') return answer.trim() !== '';
  if (Array.isArray(answer)) return answer.length > 0;
  return Number.isFinite(answer);
}

/** Whether `answer` names an option or item `q` doesn't have (any more). */
export function isOutdated(q: ItemQuestion, answer: Answer | undefined): boolean {
  const ids = q.type === 'single' || q.type === 'multi' ? q.options : q.type === 'rank' ? q.items : undefined;
  if (!ids || answer === undefined || answer === null) return false;
  const given = Array.isArray(answer) ? answer : typeof answer === 'string' ? [answer] : [];
  return given.some((id) => !ids.some((o) => o.id === id));
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function scoreQuestion(q: ItemQuestion, key: KeyEntry | undefined, answer: Answer | undefined): QuestionResult {
  const answered = isAnswered(q, answer);
  const scorable = isScorable(q);
  const max = scorable ? q.points : 0;
  if (!scorable || !key) return { answered, scorable, points: 0, maxPoints: max };
  if (!answered) return { answered, scorable, correct: false, points: 0, maxPoints: max };
  if (isOutdated(q, answer)) return { answered, scorable, outdated: true, points: 0, maxPoints: 0 };

  let fraction = 0;
  switch (q.type) {
    case 'single':
      fraction = key.correct?.[0] === answer ? 1 : 0;
      break;
    case 'multi': {
      // Without duplicates: answers can come from a client that doesn't follow the UI.
      const chosen = Array.isArray(answer) ? [...new Set(answer)] : [];
      const correct = key.correct ?? [];
      if (key.scoring === 'partial') {
        const hits = chosen.filter((c) => correct.includes(c)).length;
        fraction = Math.min(1, Math.max(0, (hits - (chosen.length - hits)) / correct.length));
      } else fraction = sameSet(chosen, correct) ? 1 : 0;
      break;
    }
    case 'rank': {
      const order = key.order ?? [];
      const given = Array.isArray(answer) ? answer : [];
      const inPlace = order.filter((id, i) => given[i] === id).length;
      fraction = key.scoring === 'partial' ? inPlace / order.length : inPlace === order.length ? 1 : 0;
      break;
    }
    case 'text':
      fraction = typeof answer === 'string' && (key.accept ?? []).some((a) => normalizeText(a) === normalizeText(answer)) ? 1 : 0;
      break;
    case 'number':
      fraction = typeof answer === 'number' && key.answer !== undefined && Math.abs(answer - key.answer) <= (key.tolerance ?? 0) + 1e-9 ? 1 : 0;
      break;
  }
  return { answered, scorable, correct: fraction === 1, points: Math.round(fraction * max * 100) / 100, maxPoints: max };
}

export interface QuizResult {
  results: Record<string, QuestionResult>;
  points: number;
  maxPoints: number;
  /** Share of points, 0–100; null for quizzes without scorable questions (surveys). */
  percent: number | null;
  answered: number;
  answerable: number;
}

export function scoreQuiz(item: QuizItem, key: QuizKey | undefined, answers: Record<string, Answer>): QuizResult {
  const results: Record<string, QuestionResult> = {};
  let points = 0;
  let maxPoints = 0;
  let answered = 0;
  for (const q of item.questions) {
    const r = scoreQuestion(q, key?.questions[q.id], answers[q.id]);
    results[q.id] = r;
    points += r.points;
    maxPoints += r.maxPoints;
    if (r.answered) answered++;
  }
  return {
    results,
    points: Math.round(points * 100) / 100,
    maxPoints,
    percent: maxPoints ? Math.round((points / maxPoints) * 100) : null,
    answered,
    answerable: item.questions.filter(isAnswerable).length,
  };
}
