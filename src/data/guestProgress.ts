import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import { applyPractice, type Game } from './gameModel';
import { parseGame } from './progressSchemas';
import type { ProgressChange } from './progressQueue';

// Guests' practice progress (step 17) stays in the browser: the same summary and per-item details
// a student has in Firestore, under "ph.guestSummary.{uid}" and "ph.guestItem.{uid}.{key}".
// progress.ts uses this instead of Firestore when the session is a guest's.

const entrySchema = z.object({
  type: z.string(),
  percent: z.number(),
  completed: z.boolean(),
  score: z.number().optional(),
  maxScore: z.number().optional(),
  timeSpentSec: z.number(),
  /** ms */
  lastActiveAt: z.number(),
  nextDueAt: z.number().nullable().optional(),
});
export type LocalEntry = z.infer<typeof entrySchema>;

const localSummarySchema = z.object({
  items: z.record(z.string(), entrySchema),
  totalTimeSec: z.number(),
  lastActiveAt: z.number().optional(),
  game: z.unknown().transform(parseGame),
});
export interface LocalSummary {
  items: Record<string, LocalEntry>;
  totalTimeSec: number;
  lastActiveAt?: number;
  game: Game;
}

export const EMPTY_LOCAL: LocalSummary = { items: {}, totalTimeSec: 0, game: parseGame(undefined) };

/**
 * The summary and details after a change, as writeProgress applies it in Firestore: fields
 * replace, time adds up, details merge entry by entry, and practice moves the game on (completing
 * an item for the first time is worth its XP).
 */
export function applyLocal(
  summary: LocalSummary,
  details: Record<string, unknown>,
  key: string,
  type: string,
  change: ProgressChange,
  now: number,
): { summary: LocalSummary; details: Record<string, unknown> } {
  const before = summary.items[key];
  const addTime = Math.round(change.addTimeSec ?? 0);
  const completedNow = change.completed === true && !before?.completed;
  const entry: LocalEntry = {
    type,
    percent: change.percent !== undefined ? Math.max(0, Math.min(100, Math.round(change.percent))) : (before?.percent ?? 0),
    completed: change.completed ?? before?.completed ?? false,
    ...(change.score !== undefined ? { score: change.score } : before?.score !== undefined ? { score: before.score } : {}),
    ...(change.maxScore !== undefined ? { maxScore: change.maxScore } : before?.maxScore !== undefined ? { maxScore: before.maxScore } : {}),
    timeSpentSec: (before?.timeSpentSec ?? 0) + addTime,
    lastActiveAt: now,
    ...(change.nextDueAt !== undefined ? { nextDueAt: change.nextDueAt } : before?.nextDueAt !== undefined ? { nextDueAt: before.nextDueAt } : {}),
  };
  const game = change.game || completedNow ? applyPractice(summary.game, key, change.game ?? {}, completedNow, now).game : summary.game;
  return {
    summary: { items: { ...summary.items, [key]: entry }, totalTimeSec: summary.totalTimeSec + addTime, lastActiveAt: now, game },
    details: change.details ? { ...details, ...change.details } : details,
  };
}

const summaryKey = (uid: string) => `guestSummary.${uid}`;
const itemKey = (uid: string, key: string) => `guestItem.${uid}.${key}`;
const detailsSchema = z.record(z.string(), z.unknown());

export const readLocalSummary = (uid: string): LocalSummary => readStored(summaryKey(uid), localSummarySchema) ?? EMPTY_LOCAL;

export const readLocalDetails = (uid: string, key: string): Record<string, unknown> => readStored(itemKey(uid, key), detailsSchema) ?? {};

/** Applies a change and stores the result; returns the new summary. */
export function writeLocal(uid: string, key: string, type: string, change: ProgressChange): LocalSummary {
  const next = applyLocal(readLocalSummary(uid), readLocalDetails(uid, key), key, type, change, Date.now());
  writeStored(summaryKey(uid), next.summary);
  if (change.details) writeStored(itemKey(uid, key), next.details);
  return next.summary;
}

export function saveLocalBadges(uid: string, ids: readonly string[]): LocalSummary {
  const summary = readLocalSummary(uid);
  const now = Date.now();
  const next = { ...summary, game: { ...summary.game, badges: { ...summary.game.badges, ...Object.fromEntries(ids.filter((id) => !(id in summary.game.badges)).map((id) => [id, now])) } } };
  writeStored(summaryKey(uid), next);
  return next;
}
