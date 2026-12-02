import { doc, getDoc, increment, onSnapshot, serverTimestamp, writeBatch, type Unsubscribe } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { z } from 'zod';
import { createActiveTimer } from './activeTime';
import { mergeNewest, parseEntries, readCache, writeCache, type Stamped } from './detailsCache';
import { firebase } from './firebase';
import { parseSummary, type Summary, type SummaryEntry } from './progressSchemas';
import { createProgressQueue, type ProgressChange, type ProgressQueue } from './progressQueue';
import { useSession } from './session';

// Practice progress (docs/plan/04-progress-core.md). Each item has progress/{uid}/items/{key};
// summaries/{uid} holds every item's percentage for overviews. Both are written together in one
// batch, at most every 30 s per item (progressQueue.ts).

// ---- The signed-in student's summary, shared by every view ----

type SummaryState = { uid: string; summary: Summary; loaded: boolean };
let state: SummaryState | undefined;
let stopSummary: Unsubscribe | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function watchSummary(uid: string) {
  if (state?.uid === uid) return;
  stopSummary?.();
  state = { uid, summary: { items: {}, totalTimeSec: 0, batches: [] }, loaded: false };
  stopSummary = onSnapshot(
    doc(firebase().db, 'summaries', uid),
    (snap) => {
      state = { uid, summary: parseSummary(snap.data()), loaded: true };
      emit();
    },
    () => undefined,
  );
  emit();
}

/** The signed-in student's progress per item; empty when signed out or without accounts. */
export function useProgressSummary(): { loaded: boolean; summary: Summary } {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  useEffect(() => {
    if (uid) watchSummary(uid);
  }, [uid]);
  const snapshot = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
  return useMemo(
    () => (snapshot && snapshot.uid === uid ? { loaded: snapshot.loaded, summary: snapshot.summary } : { loaded: !uid, summary: { items: {}, totalTimeSec: 0, batches: [] } }),
    [snapshot, uid],
  );
}

// ---- Writing ----

/** Items known to exist in Firestore, so updates don't overwrite their openedAt. */
const knownItems = new Set<string>();

async function writeProgress(uid: string, key: string, type: string, change: ProgressChange) {
  const { db } = firebase();
  const itemRef = doc(db, 'progress', uid, 'items', key);
  const summaryEntry = state?.uid === uid ? state.summary.items[key] : undefined;
  if (summaryEntry) knownItems.add(`${uid}/${key}`);
  if (!knownItems.has(`${uid}/${key}`) && (await getDoc(itemRef).catch(() => undefined))?.exists()) knownItems.add(`${uid}/${key}`);
  const exists = knownItems.has(`${uid}/${key}`);

  const addTime = Math.round(change.addTimeSec ?? 0);
  const wasCompleted = summaryEntry?.completed ?? false;
  // completedAt is set once when an item is first completed, and cleared when it is undone.
  const completedAt = change.completed === true ? (wasCompleted ? undefined : serverTimestamp()) : change.completed === false ? null : undefined;

  const fields = {
    ...(change.percent !== undefined ? { percent: Math.max(0, Math.min(100, Math.round(change.percent))) } : {}),
    ...(change.score !== undefined ? { score: change.score } : {}),
    ...(change.maxScore !== undefined ? { maxScore: change.maxScore } : {}),
  };

  const batch = writeBatch(db);
  if (exists) {
    batch.set(
      itemRef,
      {
        ...fields,
        lastActiveAt: serverTimestamp(),
        ...(completedAt !== undefined ? { completedAt } : {}),
        ...(addTime ? { timeSpentSec: increment(addTime) } : {}),
        ...(change.details ? { details: change.details } : {}),
      },
      { merge: true },
    );
  } else {
    batch.set(itemRef, {
      contentKey: key,
      type,
      openedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
      completedAt: completedAt ?? null,
      percent: 0,
      timeSpentSec: Math.min(addTime, 3600),
      details: change.details ?? {},
      ...fields,
    });
  }
  batch.set(
    doc(db, 'summaries', uid),
    {
      items: {
        [key]: {
          type,
          ...fields,
          ...(change.completed !== undefined ? { completed: change.completed } : {}),
          ...(!exists && change.completed === undefined ? { completed: false, percent: fields.percent ?? 0 } : {}),
          timeSpentSec: increment(addTime),
          lastActiveAt: serverTimestamp(),
        },
      },
      lastActiveAt: serverTimestamp(),
      totalTimeSec: increment(addTime),
    },
    { merge: true },
  );
  await batch.commit();
  knownItems.add(`${uid}/${key}`);
}

let queue: { uid: string; queue: ProgressQueue } | undefined;

function queueFor(uid: string): ProgressQueue {
  if (queue?.uid !== uid) {
    void queue?.queue.flushAll();
    queue = { uid, queue: createProgressQueue({ write: (key, type, change) => writeProgress(uid, key, type, change) }) };
  }
  return queue.queue;
}

// Leaving or hiding the page writes what is pending (Firestore keeps it locally if offline).
if (typeof document !== 'undefined') {
  const flushAll = () => void queue?.queue.flushAll();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushAll());
  window.addEventListener('pagehide', flushAll);
}

export interface ItemProgress {
  /** This item's line in the summary, once the student has opened it. */
  record?: SummaryEntry;
  report: (change: ProgressChange) => void;
  /** Writes pending changes now. */
  flush: () => void;
}

/**
 * Progress of one item for the signed-in student. Opening the item (mounting the hook) records
 * it as opened. Without an account, everything is a no-op.
 */
export function useItemProgress(key: string, type: string): ItemProgress {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const { summary } = useProgressSummary();

  const report = useCallback(
    (change: ProgressChange) => {
      if (uid) queueFor(uid).add(key, type, change);
    },
    [uid, key, type],
  );
  const flush = useCallback(() => {
    if (uid) void queueFor(uid).flush(key);
  }, [uid, key]);

  useEffect(() => {
    if (!uid) return;
    queueFor(uid).add(key, type, {});
    return () => void queueFor(uid).flush(key);
  }, [uid, key, type]);

  return { record: summary.items[key], report, flush };
}

/**
 * The item's stored details (per question, card or task) for the signed-in student, read once
 * (from Firestore's local copy when offline). Changes go through `useItemProgress().report`.
 */
export function useItemDetails(key: string): { loaded: boolean; details: Record<string, unknown> } {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const [state, setState] = useState<{ id: string; details: Record<string, unknown> }>();
  const id = `${uid}/${key}`;
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    getDoc(doc(firebase().db, 'progress', uid, 'items', key))
      .then((snap) => (snap.data()?.details as Record<string, unknown> | undefined) ?? {})
      .catch(() => ({}))
      .then((details) => !cancelled && setState({ id, details }));
    return () => {
      cancelled = true;
    };
  }, [uid, key, id]);
  if (!uid) return { loaded: session.status !== 'loading', details: {} };
  return state?.id === id ? { loaded: true, details: state.details } : { loaded: false, details: {} };
}

/**
 * An item's details entry by entry (cards, tasks), from the account and this browser's copy,
 * newest first (detailsCache.ts). `save` stamps and caches an entry at once and returns it; report
 * it with `useItemProgress().report` (the whole entry: pending changes merge per entry).
 */
export function useCachedDetails<T extends Stamped>(key: string, schema: z.ZodType<T>): { loaded: boolean; values: Record<string, T>; save: (id: string, value: T) => T } {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : 'local';
  const stored = useItemDetails(key);
  const [cached] = useState(() => readCache(uid, key, schema));
  const [changes, setChanges] = useState<Record<string, T>>({});
  const values = useMemo(() => ({ ...mergeNewest(parseEntries(stored.details, schema), cached), ...changes }), [stored.details, schema, cached, changes]);
  const save = useCallback(
    (id: string, value: T) => {
      const stamped = { ...value, u: Date.now() };
      setChanges((c) => ({ ...c, [id]: stamped }));
      writeCache(uid, key, schema, id, stamped);
      return stamped;
    },
    [uid, key, schema],
  );
  return { loaded: stored.loaded, values, save };
}

const INTERACTIONS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

/**
 * Counts active seconds on the current page (tab visible, activity in the last minute) and
 * hands them to `onTime` every 30 s and when the page closes. Returns the seconds counted so far.
 */
export function useActiveTime(onTime: (seconds: number) => void): number {
  const [total, setTotal] = useState(0);
  const onTimeRef = useRef(onTime);
  useEffect(() => {
    onTimeRef.current = onTime;
  }, [onTime]);

  useEffect(() => {
    const timer = createActiveTimer({ isVisible: () => document.visibilityState === 'visible' });
    let lastMove = 0;
    const interact = () => timer.interact();
    // Pointer movement counts as activity too, but at most once per 5 s.
    const move = () => {
      if (Date.now() - lastMove > 5_000) {
        lastMove = Date.now();
        timer.interact();
      }
    };
    const hand = () => {
      const seconds = timer.take();
      if (seconds) onTimeRef.current(seconds);
    };
    INTERACTIONS.forEach((e) => window.addEventListener(e, interact, { passive: true, capture: true }));
    window.addEventListener('pointermove', move, { passive: true });
    let elapsed = 0;
    const tick = setInterval(() => {
      timer.tick();
      elapsed++;
      setTotal((t) => t + 1);
      if (elapsed % 30 === 0) hand();
    }, 1_000);
    const onHide = () => document.visibilityState === 'hidden' && hand();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(tick);
      INTERACTIONS.forEach((e) => window.removeEventListener(e, interact, { capture: true }));
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', onHide);
      hand();
    };
  }, []);

  return total;
}

// ---- Instructors ----

/** Live summaries of several students (a batch's members), keyed by uid. */
export function useSummaries(uids: readonly string[]): Record<string, Summary> {
  const [summaries, setSummaries] = useState<Record<string, Summary>>({});
  const key = [...uids].sort().join(',');
  useEffect(() => {
    const ids = key ? key.split(',') : [];
    const stops = ids.map((uid) =>
      onSnapshot(
        doc(firebase().db, 'summaries', uid),
        (snap) => setSummaries((all) => ({ ...all, [uid]: parseSummary(snap.data()) })),
        () => undefined,
      ),
    );
    return () => stops.forEach((s) => s());
  }, [key]);
  return summaries;
}

/** For account deletion: the uid whose queue must not write any more. */
export function stopProgressFor(uid: string) {
  if (queue?.uid === uid) queue = undefined;
  if (state?.uid === uid) {
    stopSummary?.();
    stopSummary = undefined;
    state = undefined;
  }
}

