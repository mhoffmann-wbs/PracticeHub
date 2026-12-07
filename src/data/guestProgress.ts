import { z } from 'zod';
import { readStored, removeStored, writeStored } from '../lib/storage';
import { applyPractice, DAYS_KEPT, streakOf, type Game } from './gameModel';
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

/** Forgets deleted items (step 41): their summary lines and details; returns the new summary. */
export function forgetLocalItems(uid: string, keys: readonly string[]): LocalSummary {
  const summary = readLocalSummary(uid);
  const next = { ...summary, items: Object.fromEntries(Object.entries(summary.items).filter(([key]) => !keys.includes(key))) };
  writeStored(summaryKey(uid), next);
  removeStored((k) => keys.some((key) => k === itemKey(uid, key)));
  return next;
}

export function saveLocalBadges(uid: string, ids: readonly string[]): LocalSummary {
  const summary = readLocalSummary(uid);
  const now = Date.now();
  const next = { ...summary, game: { ...summary.game, badges: { ...summary.game.badges, ...Object.fromEntries(ids.filter((id) => !(id in summary.game.badges)).map((id) => [id, now])) } } };
  writeStored(summaryKey(uid), next);
  return next;
}

// ---- Moving to an account (step 18) ----

/** An item as the account has it in Firestore, if it does. */
export interface AccountItem {
  percent: number;
  completed: boolean;
  score?: number;
  maxScore?: number;
  /** ms */
  lastActiveAt?: number;
  details: Record<string, unknown>;
}

export interface MergedItem {
  percent: number;
  completed: boolean;
  /** The guest's score, when it is newer than the account's (or the account has none). */
  score?: { score: number; maxScore?: number };
  nextDueAt?: number | null;
  /** Detail entries to write: the guest's, where the account has none or an older one. */
  details: Record<string, unknown>;
  addTimeSec: number;
}

const stampOf = (value: unknown) => (value && typeof value === 'object' && typeof (value as { u?: unknown }).u === 'number' ? (value as { u: number }).u : undefined);

/**
 * A guest's item merged into the account's: the higher percentage, done if either is, the newer
 * score, detail entries per entry (the newer by their change time `u`; without one the account's
 * stays), and the guest's time added.
 */
export function mergeItem(account: AccountItem | undefined, local: LocalEntry, localDetails: Record<string, unknown>): MergedItem {
  const guestNewer = !account || (account.lastActiveAt ?? 0) <= local.lastActiveAt;
  const details: Record<string, unknown> = {};
  for (const [id, value] of Object.entries(localDetails)) {
    if (!account || !(id in account.details)) details[id] = value;
    else {
      const mine = stampOf(value);
      const theirs = stampOf(account.details[id]);
      if (mine !== undefined && (theirs === undefined || mine > theirs)) details[id] = value;
    }
  }
  return {
    percent: Math.max(account?.percent ?? 0, local.percent),
    completed: !!account?.completed || local.completed,
    ...(local.score !== undefined && (guestNewer || account?.score === undefined) ? { score: { score: local.score, ...(local.maxScore !== undefined ? { maxScore: local.maxScore } : {}) } } : {}),
    ...(local.nextDueAt !== undefined && guestNewer ? { nextDueAt: local.nextDueAt } : {}),
    details,
    addTimeSec: local.timeSpentSec,
  };
}

/** Two games together: XP and topic tallies add up, days and badges join (a badge keeps its first time). Today's XP caps start from the account's. */
export function mergeGame(account: Game, guest: Game): Game {
  const days = [...new Set([...account.days, ...guest.days])].sort().slice(-DAYS_KEPT);
  const topics = { ...account.topics };
  for (const [topic, { c, n }] of Object.entries(guest.topics)) topics[topic] = { c: (topics[topic]?.c ?? 0) + c, n: (topics[topic]?.n ?? 0) + n };
  const badges = { ...account.badges };
  for (const [id, at] of Object.entries(guest.badges)) badges[id] = Math.min(badges[id] ?? Infinity, at);
  const today = days.at(-1);
  return {
    xp: account.xp + guest.xp,
    days,
    best: Math.max(account.best, guest.best, today ? streakOf(days, today).current : 0),
    cap: account.cap,
    topics,
    live: { ...guest.live, ...account.live },
    badges,
    games: { ...guest.games, ...account.games },
  };
}
