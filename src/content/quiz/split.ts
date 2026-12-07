import { contentKey } from '../schema.ts';
import type { ItemQuestion, KeyEntry, Quiz, QuizItem, QuizKey } from './model.ts';

/** Splits a quiz into what the app downloads (no answers) and the answer key. */
export function splitQuiz(quiz: Quiz, lang: 'en' | 'de', images: readonly string[] = []): { item: QuizItem; key: QuizKey } {
  const key = contentKey('quiz', quiz.meta.id);
  const keys: Record<string, KeyEntry> = {};
  const all: ItemQuestion[] = quiz.questions.map((q): ItemQuestion => {
    const base = { id: q.id, title: q.title, body: q.body, points: q.points, ...(q.time ? { time: q.time } : {}), ...(q.topics ? { topics: q.topics } : {}) };
    const explanation = 'explanation' in q && q.explanation ? { explanation: q.explanation } : {};
    switch (q.type) {
      case 'single':
      case 'multi': {
        const correct = q.options.filter((o) => o.correct).map((o) => o.id);
        keys[q.id] = { correct, scoring: q.scoring, ...explanation };
        return { ...base, type: q.type, options: q.options.map(({ id, text }) => ({ id, text })), poll: correct.length === 0 };
      }
      case 'rank':
        keys[q.id] = { ...(q.ordered ? { order: q.items.map((i) => i.id) } : {}), scoring: q.scoring, ...explanation };
        // Sorted by id, so the order in the file doesn't give the answer away.
        return { ...base, type: 'rank', items: [...q.items].sort((a, b) => a.id.localeCompare(b.id)), ordered: q.ordered };
      case 'text':
        keys[q.id] = { accept: q.accept, ...explanation };
        return { ...base, type: 'text' };
      case 'number':
        keys[q.id] = { answer: q.answer, tolerance: q.tolerance, ...explanation };
        return { ...base, type: 'number' };
      case 'wordcloud':
        return { ...base, type: 'wordcloud', max: q.max };
      case 'scale':
        return { ...base, type: 'scale', min: q.min, max: q.max, ...(q.low ? { low: q.low } : {}), ...(q.high ? { high: q.high } : {}) };
      case 'info':
        return { ...base, type: 'info' };
    }
  });
  // Hidden questions stay out of what students get; instructors' overview shows them in place.
  const questions = all.filter((_, i) => !quiz.questions[i]!.hidden);
  const hiddenQuestions = all.flatMap((q, position) => (quiz.questions[position]!.hidden ? [{ ...q, position }] : []));
  const { meta } = quiz;
  return {
    item: {
      key,
      id: meta.id,
      title: meta.title,
      description: meta.description,
      courses: meta.courses,
      topics: meta.topics,
      lang,
      modes: meta.modes,
      shuffleOptions: meta.shuffleOptions,
      timePerQuestion: meta.timePerQuestion,
      passPercent: meta.passPercent,
      intro: quiz.intro,
      questions,
      ...(hiddenQuestions.length ? { hiddenQuestions } : {}),
      ...(images.length ? { images: [...images] } : {}),
    },
    key: { key, questions: keys },
  };
}
