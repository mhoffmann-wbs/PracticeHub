import { newQuestionId, optionId } from '../../../content/quiz/ids';
import type { Question, QuestionType, Quiz } from '../../../content/quiz/model';
import { slugify } from '../../../content/markdown';
import { parseQuiz } from '../../../content/quiz/parse';
import { serializeQuiz } from '../../../content/quiz/serialize';

// Helpers for editing a quiz in the form: new questions, type changes that keep what still fits.

export function emptyQuiz(course: string | undefined): Quiz {
  return {
    meta: {
      id: 'my-quiz',
      title: '',
      courses: course ? [course] : [],
      topics: [],
      visibility: 'public',
      authors: [],
      modes: ['self', 'timed', 'live'],
      shuffleOptions: true,
      timePerQuestion: 30,
    },
    intro: '',
    questions: [newQuestion('single', new Set())],
  };
}

export const withOptionIds = <T extends { text: string }>(items: T[]) => items.map((i) => ({ ...i, id: optionId(i.text) }));

/** The options (or ranking items) of `from`, with their ids: edited options keep theirs. */
const choicesOf = (from?: Question) =>
  from?.type === 'single' || from?.type === 'multi' ? from.options : from?.type === 'rank' ? from.items : undefined;

export function newQuestion(type: QuestionType, taken: ReadonlySet<string>, from?: Question): Question {
  const base = { id: from?.id ?? newQuestionId(taken), title: from?.title ?? '', body: from?.body ?? '', points: from?.points ?? 1, ...(from?.hidden ? { hidden: true } : {}) };
  const explanation = from && 'explanation' in from && from.explanation ? { explanation: from.explanation } : {};
  const choices = choicesOf(from) ?? withOptionIds([{ text: '' }, { text: '' }]);
  switch (type) {
    case 'single':
    case 'multi': {
      const correct = from?.type === 'single' || from?.type === 'multi' ? from.options.map((o) => o.correct) : [];
      return { ...base, type, options: choices.map(({ id, text }, i) => ({ id, text, correct: correct[i] ?? false })), scoring: 'all', ...explanation };
    }
    case 'rank':
      return { ...base, type, items: choices.map(({ id, text }) => ({ id, text })), ordered: true, scoring: 'all', ...explanation };
    case 'text':
      return { ...base, type, accept: from?.type === 'text' ? from.accept : [''], ...explanation };
    case 'number':
      return { ...base, type, answer: from?.type === 'number' ? from.answer : 0, tolerance: from?.type === 'number' ? from.tolerance : 0, ...explanation };
    case 'scale':
      return { ...base, type, min: 1, max: 5 };
    case 'wordcloud':
      return { ...base, type, max: 3 };
    case 'info':
      return { ...base, type };
  }
}

/**
 * A new quiz started from an existing one: a new title (the id follows it), no authors and no
 * longer a translation; questions, settings and set stay. Question ids only need to be unique
 * within a file, so they are kept.
 */
export const copyOfQuiz = (quiz: Quiz, title: string): Quiz => ({
  ...quiz,
  meta: { ...quiz.meta, id: idFromTitle(title), title, authors: [], translationOf: undefined },
});

/** The Markdown of a copy of the quiz in `source`, titled `titleOf(title)` (unchanged if it doesn't parse). */
export function copySource(source: string, titleOf: (title: string) => string): string {
  const quiz = parseQuiz(source, 'quiz.md', { draft: true }).quiz;
  return quiz ? serializeQuiz(copyOfQuiz(quiz, titleOf(quiz.meta.title))) : source;
}

/** The quiz id follows the title (it only matters once a quiz is published to the repo). */
export const idFromTitle = (title: string) => slugify(title) || 'my-quiz';
