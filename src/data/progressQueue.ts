import { mergeGameChanges, type GameChange } from './gameModel';

// Collects progress changes per item and writes them at most once per interval, so a student
// generates few Firestore writes (docs/architecture.md, "Quotas"). Pure logic: the Firestore
// writer is passed in, which keeps this testable with fake timers.

export interface ProgressChange {
  /** 0–100. */
  percent?: number;
  /** true marks the item done, false undoes that. */
  completed?: boolean;
  score?: number;
  maxScore?: number;
  /** Per question/card/task data; merged key by key. */
  details?: Record<string, unknown>;
  /** Seconds of active time to add. */
  addTimeSec?: number;
  /** Practice for streaks and XP (completing an item adds its XP by itself). */
  game?: GameChange;
  /** Flashcard packs: when the next card is due (ms), kept in the summary. */
  nextDueAt?: number | null;
}

export function mergeChanges(a: ProgressChange, b: ProgressChange): ProgressChange {
  const merged: ProgressChange = { ...a, ...b, addTimeSec: (a.addTimeSec ?? 0) + (b.addTimeSec ?? 0) };
  if (a.details || b.details) merged.details = { ...a.details, ...b.details };
  const game = mergeGameChanges(a.game, b.game);
  if (game) merged.game = game;
  return merged;
}

export type ProgressWriter = (contentKey: string, type: string, change: ProgressChange) => Promise<void>;

export interface QueueOptions {
  write: ProgressWriter;
  /** At most one write per item in this time. */
  intervalMs?: number;
  now?: () => number;
  onError?: (err: unknown) => void;
}

export function createProgressQueue({ write, intervalMs = 30_000, now = Date.now, onError = console.error }: QueueOptions) {
  const pending = new Map<string, { type: string; change: ProgressChange }>();
  const lastWrite = new Map<string, number>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  async function flush(key: string): Promise<void> {
    const timer = timers.get(key);
    if (timer) clearTimeout(timer);
    timers.delete(key);
    const entry = pending.get(key);
    if (!entry) return;
    pending.delete(key);
    lastWrite.set(key, now());
    try {
      await write(key, entry.type, entry.change);
    } catch (err) {
      // Offline writes don't fail (Firestore queues them); failures here are rejected writes.
      onError(err);
    }
  }

  function schedule(key: string) {
    if (timers.has(key)) return;
    const wait = Math.max(0, (lastWrite.get(key) ?? -Infinity) + intervalMs - now());
    timers.set(key, setTimeout(() => void flush(key), wait));
  }

  return {
    /** Records a change; it is written right away, or at the end of the item's interval. */
    add(key: string, type: string, change: ProgressChange) {
      const current = pending.get(key);
      pending.set(key, { type, change: current ? mergeChanges(current.change, change) : mergeChanges({}, change) });
      schedule(key);
    },
    /** Writes what is pending now (leaving a page, hiding the tab). */
    flush,
    flushAll: () => Promise.all([...pending.keys()].map(flush)).then(() => undefined),
    hasPending: (key: string) => pending.has(key),
  };
}

export type ProgressQueue = ReturnType<typeof createProgressQueue>;
