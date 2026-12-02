import { createEmptyCard, fsrs, type Card as FsrsCard, type Grade } from 'ts-fsrs';
import { z } from 'zod';

// Spaced repetition with FSRS (ts-fsrs). Each card's state is stored compactly in the pack's
// progress details (or the browser for own packs), keyed by card id.

/** FSRS memory state, compact: times in ms. */
const reviewSchema = z.object({
  due: z.number(),
  /** Stability in days. */
  s: z.number(),
  /** Difficulty. */
  d: z.number(),
  /** Scheduled days. */
  sd: z.number(),
  /** Reviews and lapses. */
  r: z.number(),
  l: z.number(),
  /** Learning step. */
  ls: z.number(),
  /** New, learning, review, relearning. */
  st: z.number().int().min(0).max(3),
  /** Last review. */
  lr: z.number().nullable(),
  /** First review (for the daily limit of new cards). */
  f: z.number(),
});

export const cardStateSchema = z.object({
  v: reviewSchema.optional(),
  /** Marked as known while browsing. */
  k: z.literal(true).optional(),
  /** Last change (ms), to tell which copy is newer (this browser's or the account's). */
  u: z.number().optional(),
});
export type CardState = z.infer<typeof cardStateSchema>;
export type CardStates = Record<string, CardState>;

export type Rating = 1 | 2 | 3 | 4;
export const RATINGS: readonly Rating[] = [1, 2, 3, 4];

/** A card counts as learned once FSRS expects to remember it for three weeks. */
export const LEARNED_STABILITY_DAYS = 21;
/** Learning cards due this soon are shown in the same session. */
export const LEARN_AHEAD_MS = 20 * 60_000;

const scheduler = fsrs();

function toFsrs(review: z.infer<typeof reviewSchema> | undefined, now: number): FsrsCard {
  if (!review) return createEmptyCard(new Date(now));
  return {
    due: new Date(review.due),
    stability: review.s,
    difficulty: review.d,
    elapsed_days: 0,
    scheduled_days: review.sd,
    learning_steps: review.ls,
    reps: review.r,
    lapses: review.l,
    state: review.st,
    last_review: review.lr === null ? undefined : new Date(review.lr),
  } as FsrsCard;
}

/** The state after rating the card now. */
export function rate(state: CardState | undefined, rating: Rating, now: number): CardState {
  const { card } = scheduler.next(toFsrs(state?.v, now), new Date(now), rating as Grade);
  return {
    ...state,
    u: now,
    v: {
      due: card.due.getTime(),
      s: Math.round(card.stability * 1e4) / 1e4,
      d: Math.round(card.difficulty * 1e4) / 1e4,
      sd: card.scheduled_days,
      r: card.reps,
      l: card.lapses,
      ls: card.learning_steps,
      st: card.state,
      lr: card.last_review?.getTime() ?? now,
      f: state?.v?.f ?? now,
    },
  };
}

/** When the card would be due next for each rating (for the buttons). */
export function preview(state: CardState | undefined, now: number): Record<Rating, number> {
  return Object.fromEntries(RATINGS.map((r) => [r, rate(state, r, now).v!.due])) as Record<Rating, number>;
}

export const isLearned = (state: CardState | undefined) => (state?.v?.s ?? 0) > LEARNED_STABILITY_DAYS;

const startOfDay = (now: number) => new Date(now).setHours(0, 0, 0, 0);

/** New cards started today (local time). */
export const newToday = (states: CardStates, now: number) => Object.values(states).filter((s) => s.v && s.v.f >= startOfDay(now)).length;

/**
 * The cards to study now, in order: due cards (most overdue first), new cards in pack order up
 * to the daily limit, then learning cards coming up within the look-ahead (so a card just seen
 * doesn't come straight back).
 */
export function studyQueue(ids: readonly string[], states: CardStates, now: number, newPerDay: number): string[] {
  const reviewed = ids.filter((id) => states[id]?.v);
  const byDue = (a: string, b: string) => states[a]!.v!.due - states[b]!.v!.due;
  const due = reviewed.filter((id) => states[id]!.v!.due <= now).sort(byDue);
  const soon = reviewed
    .filter((id) => {
      const v = states[id]!.v!;
      return v.due > now && (v.st === 1 || v.st === 3) && v.due <= now + LEARN_AHEAD_MS;
    })
    .sort(byDue);
  const fresh = ids.filter((id) => !states[id]?.v).slice(0, Math.max(0, newPerDay - newToday(states, now)));
  return [...due, ...fresh, ...soon];
}

/** A card in a queue over several packs. */
export interface QueuedCard {
  pack: number;
  id: string;
}

/**
 * The study queue over several packs (e.g. every card due today): each pack's queue, merged by
 * due time, new cards (if `newPerDay` allows them) after the due ones. One pack keeps its own order.
 */
export function mixedQueue(packs: readonly { ids: readonly string[]; states: CardStates; newPerDay: number }[], now: number): QueuedCard[] {
  const queues = packs.map((p, pack) => studyQueue(p.ids, p.states, now, p.newPerDay).map((id) => ({ pack, id, due: p.states[id]?.v?.due ?? now })));
  const all = queues.flat();
  if (packs.length > 1) all.sort((a, b) => a.due - b.due);
  return all.map(({ pack, id }) => ({ pack, id }));
}

export interface PackStats {
  total: number;
  learned: number;
  /** Reviewed cards due now. */
  due: number;
  /** Never reviewed. */
  unseen: number;
  /** When the next reviewed card is due (null: none). */
  nextDue: number | null;
}

export function packStats(ids: readonly string[], states: CardStates, now: number): PackStats {
  const reviewed = ids.flatMap((id) => states[id]?.v ?? []);
  const later = reviewed.filter((v) => v.due > now).map((v) => v.due);
  return {
    total: ids.length,
    learned: ids.filter((id) => isLearned(states[id])).length,
    due: reviewed.filter((v) => v.due <= now).length,
    unseen: ids.length - reviewed.length,
    nextDue: later.length ? Math.min(...later) : null,
  };
}

/** When the first reviewed card of the pack is due (past or future); null when none is reviewed. For the Today page. */
export function nextDue(ids: readonly string[], states: CardStates): number | null {
  const dues = ids.flatMap((id) => states[id]?.v?.due ?? []);
  return dues.length ? Math.min(...dues) : null;
}

/** Reviewed cards due by `until`. */
export function dueBy(ids: readonly string[], states: CardStates, until: number): number {
  return ids.filter((id) => (states[id]?.v?.due ?? Infinity) <= until).length;
}

/** Pack progress for the summary: learned of all cards. */
export const learnedPercent = (stats: PackStats) => (stats.total ? Math.round((stats.learned / stats.total) * 100) : 0);
