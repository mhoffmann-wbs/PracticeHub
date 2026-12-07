import type { Question, Quiz, QuizKey } from './model.ts';

// Language versions of a quiz (docs/plan/38-multilingual-quizzes.md). A translation has its
// original's questions (same ids) with the same options in the same places; the build gives its
// options the original's ids, so every version can be played for the same timed quiz or live
// session and the answers are scored and counted as one.

/** Where a translation doesn't match its original, one message per problem. */
export function translationMismatches(original: Quiz, translation: Quiz): string[] {
  const problems: string[] = [];
  const mine = new Map(translation.questions.map((q) => [q.id, q]));
  for (const q of original.questions) {
    const t = mine.get(q.id);
    const problem = t ? questionMismatch(q, t) : `missing (the original "${original.meta.id}" has it)`;
    if (problem) problems.push(`question ${q.id}: ${problem}`);
  }
  for (const t of translation.questions) {
    if (!original.questions.some((q) => q.id === t.id)) problems.push(`question ${t.id}: not in the original "${original.meta.id}"`);
  }
  return problems;
}

function questionMismatch(q: Question, t: Question): string | undefined {
  if (t.type !== q.type) return `type ${t.type}, the original's is ${q.type}`;
  if (t.points !== q.points) return `${t.points} points, the original has ${q.points}`;
  if (!!t.hidden !== !!q.hidden) return q.hidden ? 'hidden in the original, so hide it here too (.hidden)' : 'hidden, but not in the original';
  if ((t.type === 'single' || t.type === 'multi') && (q.type === 'single' || q.type === 'multi')) {
    if (t.options.length !== q.options.length) return `${t.options.length} options, the original has ${q.options.length}`;
    if (t.options.some((o, i) => o.correct !== q.options[i]!.correct)) return 'the correct options differ from the original (options are matched by position)';
    if (t.scoring !== q.scoring) return `scoring ${t.scoring}, the original's is ${q.scoring}`;
  }
  if (t.type === 'rank' && q.type === 'rank') {
    if (t.items.length !== q.items.length) return `${t.items.length} items, the original has ${q.items.length}`;
    if (t.ordered !== q.ordered || t.scoring !== q.scoring) return 'ordering or scoring differs from the original';
  }
  if (t.type === 'scale' && q.type === 'scale' && (t.min !== q.min || t.max !== q.max)) return `scale ${t.min}–${t.max}, the original's is ${q.min}–${q.max}`;
  if (t.type === 'number' && q.type === 'number' && (t.answer !== q.answer || t.tolerance !== q.tolerance)) return 'answer or tolerance differs from the original';
  if (t.type === 'wordcloud' && q.type === 'wordcloud' && t.max !== q.max) return `max ${t.max}, the original's is ${q.max}`;
  return undefined;
}

/** The translation with its original's option and item ids, by position (for a translation without mismatches). */
export function withOriginalIds(original: Quiz, translation: Quiz): Quiz {
  const originals = new Map(original.questions.map((q) => [q.id, q]));
  const questions = translation.questions.map((t): Question => {
    const q = originals.get(t.id);
    if ((t.type === 'single' || t.type === 'multi') && (q?.type === 'single' || q?.type === 'multi')) {
      return { ...t, options: t.options.map((o, i) => ({ ...o, id: q.options[i]?.id ?? o.id })) };
    }
    if (t.type === 'rank' && q?.type === 'rank') return { ...t, items: t.items.map((o, i) => ({ ...o, id: q.items[i]?.id ?? o.id })) };
    return t;
  });
  return { ...translation, questions };
}

/** `key` with each text question also accepting the answers of the other versions' keys. */
export function withOtherAccepts(key: QuizKey, others: readonly QuizKey[]): QuizKey {
  const questions = Object.fromEntries(
    Object.entries(key.questions).map(([id, entry]) => {
      if (!entry.accept) return [id, entry];
      return [id, { ...entry, accept: [...new Set([...entry.accept, ...others.flatMap((o) => o.questions[id]?.accept ?? [])])] }];
    }),
  );
  return { ...key, questions };
}
