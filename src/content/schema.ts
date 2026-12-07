import { z } from 'zod';
import { badgeSchema } from './badgeSchema.ts';
import { LANGUAGES } from './frontMatter.ts';
import { courseSchema, setSchema, topicSchema } from './vocabSchema.ts';
import { datasetRefSchema } from './warmups/model.ts';

// The build output the app reads: content/catalog.json and content/<type>/<id>.json.
// Parsed with z.object (not strict) so an older app keeps working when fields are added.

export const catalogEntrySchema = z.object({
  /** "<type>:<id>", the content key progress and assignments use. */
  key: z.string(),
  type: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  courses: z.array(z.string()),
  topics: z.array(z.string()),
  lang: z.enum(LANGUAGES),
  visibility: z.enum(['public', 'hidden']),
  /** Plain text for search. */
  excerpt: z.string(),
  pinned: z.boolean().optional(),
  order: z.number().optional(),
  /** Number of questions, cards or tasks. */
  count: z.number().optional(),
  /** Rough time needed, in minutes. */
  minutes: z.number().optional(),
  /** The source file, relative to content/ (for editing and links to GitHub). */
  source: z.string().optional(),
  /** Warmups: the series they belong to (ordered by `order`). */
  series: z.string().optional(),
  /** Warmups: the dataset they use. */
  dataset: z.string().optional(),
  /** The set (sets.yml) the item belongs to; lists can be filtered by it. */
  set: z.string().optional(),
  /** The id of the item (same type, another language) this one translates; lists show them as one. */
  translationOf: z.string().optional(),
});

export const catalogSchema = z.object({
  /** Changes whenever any built content changes; used to bust caches. */
  version: z.string(),
  defaultLanguage: z.enum(LANGUAGES),
  courses: z.array(courseSchema),
  topics: z.array(topicSchema),
  sets: z.array(setSchema).default([]),
  /** Datasets warmups can use. */
  datasets: z.array(datasetRefSchema).default([]),
  /** Badges students can earn (content/badges.yml). */
  badges: z.array(badgeSchema).default([]),
  /** Content keys of items deleted from the library (content/deleted.yml): the app cleans up what it keeps about them. */
  deleted: z.array(z.string()).default([]),
  entries: z.array(catalogEntrySchema),
});

export type CatalogEntry = z.infer<typeof catalogEntrySchema>;
export type Catalog = z.infer<typeof catalogSchema>;

export const contentKey = (type: string, id: string) => `${type}:${id}`;
export const itemPath = (type: string, id: string) => `${type}/${id}.json`;
