import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { EMPTY_GAME, type Game } from './gameModel';

const pendingTimestamp = z.instanceof(Timestamp).nullable();

/** One item's line in summaries/{uid}.items. */
export const summaryEntrySchema = z.object({
  type: z.string(),
  percent: z.number().default(0),
  completed: z.boolean().default(false),
  score: z.number().optional(),
  maxScore: z.number().optional(),
  timeSpentSec: z.number().default(0),
  lastActiveAt: pendingTimestamp.optional(),
  /** Flashcard packs: when the next reviewed card is due (ms), for the Today page. */
  nextDueAt: z.number().nullable().optional(),
});
export type SummaryEntry = z.infer<typeof summaryEntrySchema>;

export const summarySchema = z.object({
  items: z.record(z.string(), z.unknown()).default({}),
  lastActiveAt: pendingTimestamp.optional(),
  totalTimeSec: z.number().default(0),
  /** The batches the student is in and their display name, kept up to date by their session: instructors' overviews query by batch. */
  batches: z.array(z.string()).default([]),
  name: z.string().optional(),
  game: z.unknown().optional(),
});

const count = z.number().int().min(0).catch(0);
const gameSchema = z.object({
  xp: count,
  days: z.array(z.string()).catch([]),
  best: count,
  cap: z.record(z.string(), z.object({ d: z.string(), xp: z.number() })).catch({}),
  topics: z.record(z.string(), z.object({ c: z.number(), n: z.number() })).catch({}),
  live: z.record(z.string(), z.string()).catch({}),
  badges: z.record(z.string(), z.number()).catch({}),
  games: z.record(z.string(), z.object({ m: z.string(), w: z.boolean() })).catch({}),
});

/** Streaks, XP and badges; malformed parts count as empty. */
export const parseGame = (data: unknown): Game => {
  const parsed = gameSchema.partial().safeParse(data ?? {});
  return parsed.success ? { ...EMPTY_GAME, ...parsed.data } : EMPTY_GAME;
};

export interface Summary {
  items: Record<string, SummaryEntry>;
  lastActiveAt?: Date;
  totalTimeSec: number;
  batches: string[];
  name?: string;
  game: Game;
}

export const EMPTY_SUMMARY: Summary = { items: {}, totalTimeSec: 0, batches: [], game: EMPTY_GAME };

/** Parses a summary document; malformed item entries are skipped rather than failing the whole summary. */
export function parseSummary(data: unknown): Summary {
  const parsed = summarySchema.safeParse(data ?? {});
  if (!parsed.success) return EMPTY_SUMMARY;
  const items: Record<string, SummaryEntry> = {};
  for (const [key, value] of Object.entries(parsed.data.items)) {
    const entry = summaryEntrySchema.safeParse(value);
    if (entry.success) items[key] = entry.data;
  }
  return { items, lastActiveAt: parsed.data.lastActiveAt?.toDate(), totalTimeSec: parsed.data.totalTimeSec, batches: parsed.data.batches, game: parseGame(parsed.data.game), ...(parsed.data.name ? { name: parsed.data.name } : {}) };
}

export type ItemStatus = 'notStarted' | 'inProgress' | 'done';

export const statusOf = (entry?: SummaryEntry): ItemStatus => (!entry ? 'notStarted' : entry.completed ? 'done' : 'inProgress');
