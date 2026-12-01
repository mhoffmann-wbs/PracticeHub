import { z } from 'zod';
import { readStored, writeStored } from '../../lib/storage';

// The student's own quizzes and their results, kept in this browser only (ph.myQuizzes,
// ph.myQuizResults). A quiz is stored as its Markdown source, the same format as in the repo.

const myQuizSchema = z.object({ id: z.string(), source: z.string(), updatedAt: z.number() });
export type MyQuiz = z.infer<typeof myQuizSchema>;

const QUIZZES = 'myQuizzes';

export function loadMyQuizzes(): MyQuiz[] {
  return (readStored(QUIZZES, z.array(myQuizSchema)) ?? []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getMyQuiz(id: string): MyQuiz | undefined {
  return loadMyQuizzes().find((q) => q.id === id);
}

/** Saves (creates or replaces) a quiz; returns its id. */
export function saveMyQuiz(source: string, id: string = crypto.randomUUID()): string {
  const others = loadMyQuizzes().filter((q) => q.id !== id);
  writeStored(QUIZZES, [{ id, source, updatedAt: Date.now() }, ...others]);
  return id;
}

export function deleteMyQuiz(id: string): void {
  writeStored(QUIZZES, loadMyQuizzes().filter((q) => q.id !== id));
  writeStored(RESULTS, loadMyResults().filter((r) => r.quizId !== id));
}

const resultSchema = z.object({
  id: z.string(),
  quizId: z.string(),
  title: z.string(),
  submittedAt: z.number(),
  points: z.number(),
  maxPoints: z.number(),
  percent: z.number().nullable(),
});
export type MyResult = z.infer<typeof resultSchema>;

const RESULTS = 'myQuizResults';

export function loadMyResults(): MyResult[] {
  return (readStored(RESULTS, z.array(resultSchema)) ?? []).sort((a, b) => b.submittedAt - a.submittedAt);
}

export function saveMyResult(result: Omit<MyResult, 'id' | 'submittedAt'>): void {
  // The newest 200 results are enough.
  writeStored(RESULTS, [{ ...result, id: crypto.randomUUID(), submittedAt: Date.now() }, ...loadMyResults()].slice(0, 200));
}
