import { z } from 'zod';
import { idSchema, LANGUAGES } from './frontMatter.ts';

// Vocabulary schemas, kept apart from the YAML parsing in vocab.ts so the app can use them
// without bundling the parser.

const localized = z.strictObject({ en: z.string().trim().min(1), de: z.string().trim().min(1) });

export const siteSchema = z.strictObject({
  title: z.string().trim().min(1),
  defaultLanguage: z.enum(LANGUAGES),
});

// Each course id needs a colour token --course-<id> in src/ui/tokens.css (light and dark).
export const courseSchema = z.strictObject({ id: idSchema, name: localized });

export const topicSchema = z.strictObject({
  id: idSchema,
  name: localized,
  courses: z.array(z.string()).min(1, 'needs at least one course'),
});

/** A named group of items (e.g. one course's practice quizzes) that lists can be filtered by. */
export const setSchema = z.strictObject({ id: idSchema, name: localized });

export type Site = z.infer<typeof siteSchema>;
export type Course = z.infer<typeof courseSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type ContentSet = z.infer<typeof setSchema>;
