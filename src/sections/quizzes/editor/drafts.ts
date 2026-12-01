import { newQuestionId, optionId } from '../../../content/quiz/ids';
import type { Question, QuestionType, Quiz } from '../../../content/quiz/model';
import { slugify } from '../../../content/markdown';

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

export function newQuestion(type: QuestionType, taken: ReadonlySet<string>, from?: Question): Question {
  const base = { id: from?.id ?? newQuestionId(taken), title: from?.title ?? '', body: from?.body ?? '', points: from?.points ?? 1 };
  const explanation = from && 'explanation' in from && from.explanation ? { explanation: from.explanation } : {};
  const texts = from?.type === 'single' || from?.type === 'multi' ? from.options.map((o) => o.text) : from?.type === 'rank' ? from.items.map((i) => i.text) : ['', ''];
  switch (type) {
    case 'single':
    case 'multi': {
      const correct = from?.type === 'single' || from?.type === 'multi' ? from.options.map((o) => o.correct) : [];
      return { ...base, type, options: texts.map((text, i) => ({ id: optionId(text), text, correct: correct[i] ?? false })), scoring: 'all', ...explanation };
    }
    case 'rank':
      return { ...base, type, items: withOptionIds(texts.map((text) => ({ text }))), ordered: true, scoring: 'all', ...explanation };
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

/** The quiz id follows the title (it only matters once a quiz is published to the repo). */
export const idFromTitle = (title: string) => slugify(title) || 'my-quiz';
