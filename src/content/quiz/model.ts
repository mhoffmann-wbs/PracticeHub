import { z } from 'zod';
import { commonFields, idSchema, LANGUAGES } from '../frontMatter.ts';

// The quiz format (docs/plan/05-quizzes-self-paced.md). A `Quiz` is the full file with answers;
// the app downloads a `QuizItem` (no answers) and loads the `QuizKey` only to check answers.

export const QUESTION_TYPES = ['info', 'single', 'multi', 'wordcloud', 'scale', 'rank', 'text', 'number'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUIZ_MODES = ['self', 'timed', 'live'] as const;

export const quizFrontMatterFields = {
  ...commonFields,
  /** Modes the quiz may be used in. */
  modes: z.array(z.enum(QUIZ_MODES)).min(1).default([...QUIZ_MODES]),
  shuffleOptions: z.boolean().default(true),
  /** Seconds per question in live mode (questions can override with time=). */
  timePerQuestion: z.number().int().min(5).max(600).default(30),
  passPercent: z.number().min(0).max(100).optional(),
  /** A set from sets.yml, e.g. one course's practice quizzes. */
  set: idSchema.optional(),
  /** Position within the set (ascending). */
  order: z.number().optional(),
  /** The id of the quiz in another language this one translates. */
  translationOf: idSchema.optional(),
};
export const quizFrontMatterSchema = z.strictObject(quizFrontMatterFields);
/** For drafts in the editor (e.g. right after an import): courses may still be missing. */
export const quizDraftFrontMatterSchema = z.strictObject({ ...quizFrontMatterFields, courses: z.array(z.string()) });
export type QuizMeta = z.infer<typeof quizFrontMatterSchema>;

const base = {
  id: z.string(),
  /** The question (Markdown, one line). */
  title: z.string(),
  /** More text below the question, e.g. code (Markdown). */
  body: z.string(),
  points: z.number().min(0),
  time: z.number().int().optional(),
  topics: z.array(z.string()).optional(),
  /** Hidden by an instructor: left out of what students get, in every mode. */
  hidden: z.boolean().optional(),
};

const option = z.object({ id: z.string(), text: z.string() });

// ---- Full question, with answers ----

export const questionSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('info') }),
  z.object({
    ...base,
    type: z.enum(['single', 'multi']),
    options: z.array(option.extend({ correct: z.boolean() })),
    scoring: z.enum(['all', 'partial']),
    explanation: z.string().optional(),
  }),
  z.object({ ...base, type: z.literal('wordcloud'), max: z.number().int().min(1).max(10) }),
  z.object({ ...base, type: z.literal('scale'), min: z.number().int(), max: z.number().int(), low: z.string().optional(), high: z.string().optional() }),
  z.object({
    ...base,
    type: z.literal('rank'),
    /** In the correct order when `ordered`. */
    items: z.array(option),
    ordered: z.boolean(),
    scoring: z.enum(['all', 'partial']),
    explanation: z.string().optional(),
  }),
  z.object({ ...base, type: z.literal('text'), accept: z.array(z.string()).min(1), explanation: z.string().optional() }),
  z.object({ ...base, type: z.literal('number'), answer: z.number(), tolerance: z.number().min(0), explanation: z.string().optional() }),
]);
export type Question = z.infer<typeof questionSchema>;

export interface Quiz {
  meta: QuizMeta;
  /** Markdown before the first question. */
  intro: string;
  questions: Question[];
}

// ---- What the app downloads: no answers ----

export const itemQuestionSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('info') }),
  z.object({ ...base, type: z.enum(['single', 'multi']), options: z.array(option), poll: z.boolean() }),
  z.object({ ...base, type: z.literal('wordcloud'), max: z.number() }),
  z.object({ ...base, type: z.literal('scale'), min: z.number(), max: z.number(), low: z.string().optional(), high: z.string().optional() }),
  z.object({ ...base, type: z.literal('rank'), items: z.array(option), ordered: z.boolean() }),
  z.object({ ...base, type: z.literal('text') }),
  z.object({ ...base, type: z.literal('number') }),
]);
export type ItemQuestion = z.infer<typeof itemQuestionSchema>;

export const quizItemSchema = z.object({
  key: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  courses: z.array(z.string()),
  topics: z.array(z.string()),
  lang: z.enum(LANGUAGES),
  modes: z.array(z.enum(QUIZ_MODES)),
  shuffleOptions: z.boolean(),
  timePerQuestion: z.number(),
  passPercent: z.number().optional(),
  intro: z.string(),
  /** The questions students get (hidden ones left out). */
  questions: z.array(itemQuestionSchema),
  /** Hidden questions, for instructors' overview only, with their position among all questions. */
  hiddenQuestions: z.array(itemQuestionSchema.and(z.object({ position: z.number().int() }))).optional(),
  /** Names of the images in quizzes/images/<id>/ (docs/plan/34-quiz-images.md). */
  images: z.array(z.string()).optional(),
});
export type QuizItem = z.infer<typeof quizItemSchema>;

export const keyEntrySchema = z.object({
  /** single/multi: the correct option ids. */
  correct: z.array(z.string()).optional(),
  /** rank: item ids in the correct order. */
  order: z.array(z.string()).optional(),
  accept: z.array(z.string()).optional(),
  answer: z.number().optional(),
  tolerance: z.number().optional(),
  scoring: z.enum(['all', 'partial']).optional(),
  explanation: z.string().optional(),
});
export type KeyEntry = z.infer<typeof keyEntrySchema>;

export const quizKeySchema = z.object({ key: z.string(), questions: z.record(z.string(), keyEntrySchema) });
export type QuizKey = z.infer<typeof quizKeySchema>;

/** A student's answer: option id (single), ids (multi, rank order, word-cloud words), text, number. */
export type Answer = string | string[] | number | null;

/** Whether a question has a right answer (polls, scales, word clouds and info slides don't). */
export function isScorable(q: ItemQuestion | Question): boolean {
  switch (q.type) {
    case 'single':
    case 'multi':
      return 'poll' in q ? !q.poll : q.options.some((o) => o.correct);
    case 'rank':
      return q.ordered;
    case 'text':
    case 'number':
      return true;
    default:
      return false;
  }
}

/** Whether a question expects an answer at all (everything but info slides). */
export const isAnswerable = (q: ItemQuestion | Question) => q.type !== 'info';
