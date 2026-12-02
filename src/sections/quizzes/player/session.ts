import { z } from 'zod';
import type { Answer, QuizItem, QuizKey } from '../../../content/quiz/model';
import { readStored, writeStored } from '../../../lib/storage';

/** A quiz ready to play, wherever it came from. */
export interface LoadedQuiz {
  /** quiz:<id> for repo quizzes, own:<uuid> for the student's own, shared:<hash> for links. */
  contentKey: string;
  kind: 'catalog' | 'own' | 'shared';
  item: QuizItem;
  /** The answers, loaded only to check (repo quizzes fetch the key file). */
  loadKey: () => Promise<QuizKey>;
}

const answerSchema = z.union([z.string(), z.array(z.string()), z.number(), z.null()]);

export const attemptStateSchema = z.object({
  /** The questions of this attempt, in order (all, or only the wrong ones on a retry). */
  questionIds: z.array(z.string()),
  /** Shuffled option/item ids per question. */
  order: z.record(z.string(), z.array(z.string())),
  answers: z.record(z.string(), answerSchema),
  /** Questions already checked ("check each question"); their answers are locked. */
  checked: z.array(z.string()),
  index: z.number().int().min(0),
  feedback: z.enum(['each', 'end']),
  startedAt: z.number(),
});
export type AttemptState = z.infer<typeof attemptStateSchema>;
export type Feedback = AttemptState['feedback'];

const storageKey = (contentKey: string) => `attempt.${contentKey}`;

/** The attempt under way in this browser, unchecked against the quiz (for the Today page). */
export const savedAttempt = (contentKey: string) => readStored(storageKey(contentKey), attemptStateSchema);

export function loadAttemptState(quiz: LoadedQuiz): AttemptState | undefined {
  const state = readStored(storageKey(quiz.contentKey), attemptStateSchema);
  // Drop saved attempts whose questions no longer exist (the quiz was edited).
  const ids = new Set(quiz.item.questions.map((q) => q.id));
  return state && state.questionIds.every((id) => ids.has(id)) && state.index < state.questionIds.length ? state : undefined;
}

export function saveAttemptState(quiz: LoadedQuiz, state: AttemptState | undefined): void {
  writeStored(storageKey(quiz.contentKey), state ?? null);
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function newAttemptState(item: QuizItem, feedback: Feedback, onlyIds?: readonly string[], random: () => number = Math.random): AttemptState {
  const questions = onlyIds ? item.questions.filter((q) => onlyIds.includes(q.id)) : item.questions;
  const order: Record<string, string[]> = {};
  for (const q of questions) {
    if ((q.type === 'single' || q.type === 'multi') && item.shuffleOptions) order[q.id] = shuffled(q.options.map((o) => o.id), random);
    // Rank items always start shuffled, so the starting order is no hint.
    if (q.type === 'rank') order[q.id] = shuffled(q.items.map((o) => o.id), random);
  }
  return { questionIds: questions.map((q) => q.id), order, answers: {}, checked: [], index: 0, feedback, startedAt: Date.now() };
}

export type { Answer };
