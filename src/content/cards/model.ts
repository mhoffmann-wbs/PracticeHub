import { z } from 'zod';
import { commonFields, idSchema, LANGUAGES } from '../frontMatter.ts';

// Flashcard packs (docs/plan/09-flashcards.md): a folder content/flashcards/<packId>/ with
// pack.md (front matter, intro, the subtopics in order) and one <subtopicId>.md per subtopic.
// A `Pack` is what the files say; the app downloads a `CardsItem` (the same, as JSON).

export const subtopicRefSchema = z.strictObject({
  id: idSchema,
  title: z.string().trim().min(1, 'must not be empty'),
  /** Only groups subtopics visually (e.g. exam domains). */
  group: z.string().trim().min(1).optional(),
});

export const DEFAULT_NEW_PER_DAY = 20;

/** How prep-app cards become subtopics: per objective ("1.1.2", grouped by task "1.1") or per task ("1.1", grouped by domain "1"). */
export const PREP_GROUPINGS = ['objective', 'task'] as const;
export type PrepGrouping = (typeof PREP_GROUPINGS)[number];

/** Where an imported pack came from, so the editor can check it for changes and pull them. */
export const importedFromSchema = z.strictObject({
  url: z.url({ protocol: /^https$/ }),
  /** For prep-app JSON: how new cards become subtopics. */
  grouping: z.enum(PREP_GROUPINGS).optional(),
});
export type ImportedFrom = z.infer<typeof importedFromSchema>;

export const packFrontMatterFields = {
  ...commonFields,
  subtopics: z.array(subtopicRefSchema).min(1, 'needs at least one subtopic'),
  /** New cards a student starts per day in spaced repetition. */
  newPerDay: z.number().int().min(1).max(500).default(DEFAULT_NEW_PER_DAY),
  importedFrom: importedFromSchema.optional(),
};
export const packFrontMatterSchema = z.strictObject(packFrontMatterFields);
/** For drafts and students' own packs: courses may still be missing. */
export const packDraftFrontMatterSchema = z.strictObject({ ...packFrontMatterFields, courses: z.array(z.string()) });
export type PackMeta = z.infer<typeof packFrontMatterSchema>;

/** Optional front matter of a subtopic file. */
export const subtopicFrontMatterSchema = z.strictObject({ topics: z.array(z.string()).optional() });

export interface Card {
  /** Stable id (`c-xxxx`, or the imported one); review state is keyed by it. */
  id: string;
  /** Markdown. */
  front: string;
  /** Markdown. */
  back: string;
}

export interface Subtopic {
  id: string;
  title: string;
  group?: string;
  /** Overrides the pack's topics for this subtopic's cards. */
  topics?: string[];
  cards: Card[];
}

export interface Pack {
  meta: PackMeta;
  /** Markdown below the front matter of pack.md. */
  intro: string;
  subtopics: Subtopic[];
}

// ---- What the app downloads (content/cards/<id>.json) ----

export const cardSchema = z.object({ id: z.string(), front: z.string(), back: z.string() });

export const cardsItemSchema = z.object({
  key: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  courses: z.array(z.string()),
  topics: z.array(z.string()),
  lang: z.enum(LANGUAGES),
  intro: z.string(),
  newPerDay: z.number(),
  importedFrom: importedFromSchema.optional(),
  /** File names in the pack's images/ folder, published at cards/<id>/images/<name>. */
  images: z.array(z.string()).optional(),
  subtopics: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      group: z.string().optional(),
      topics: z.array(z.string()).optional(),
      cards: z.array(cardSchema),
    }),
  ),
});
export type CardsItem = z.infer<typeof cardsItemSchema>;

/** What the app shows of a pack (the build writes it for repo packs). */
export function toCardsItem(pack: Pack, key: string, lang: (typeof LANGUAGES)[number], images: readonly string[] = []): CardsItem {
  const { meta } = pack;
  return {
    key,
    id: meta.id,
    title: meta.title,
    ...(meta.description ? { description: meta.description } : {}),
    courses: meta.courses,
    topics: meta.topics,
    lang,
    intro: pack.intro,
    newPerDay: meta.newPerDay,
    ...(meta.importedFrom ? { importedFrom: meta.importedFrom } : {}),
    ...(images.length ? { images: [...images] } : {}),
    subtopics: pack.subtopics,
  };
}

/** A downloaded pack back as files' content (visibility and authors aren't in the item). */
export function fromCardsItem(item: CardsItem): Pack {
  return {
    meta: {
      id: item.id,
      title: item.title,
      ...(item.description ? { description: item.description } : {}),
      courses: item.courses,
      topics: item.topics,
      lang: item.lang,
      visibility: 'public',
      authors: [],
      newPerDay: item.newPerDay,
      ...(item.importedFrom ? { importedFrom: item.importedFrom } : {}),
      subtopics: item.subtopics.map(({ id, title, group }) => ({ id, title, ...(group ? { group } : {}) })),
    },
    intro: item.intro,
    subtopics: item.subtopics,
  };
}

export const cardCount = (pack: { subtopics: readonly { cards: readonly unknown[] }[] }) => pack.subtopics.reduce((n, s) => n + s.cards.length, 0);

/** A card id like "c-4k2x" not in `taken`. */
export function newCardId(taken: ReadonlySet<string>, random: () => number = Math.random): string {
  for (;;) {
    const id = `c-${Math.floor(random() * 36 ** 4)
      .toString(36)
      .padStart(4, '0')}`;
    if (!taken.has(id)) return id;
  }
}

/** Imported ids made safe for headings and Firestore keys: "1.1-c01" → "1-1-c01". */
export const sanitizeCardId = (id: string) =>
  id
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'card';
