import { deleteField, doc, FieldPath, getDoc, increment, onSnapshot, serverTimestamp, setDoc, Timestamp, writeBatch, type Unsubscribe } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { z } from 'zod';
import { createActiveTimer } from './activeTime';
import { mergeNewest, parseEntries, readCache, writeCache, type Stamped } from './detailsCache';
import { firebase } from './firebase';
import { applyPractice } from './gameModel';
import { forgetLocalItems, readLocalDetails, readLocalSummary, saveLocalBadges, writeLocal, type LocalSummary } from './guestProgress';
import { EMPTY_SUMMARY, parseSummary, type Summary, type SummaryEntry } from './progressSchemas';
import { createProgressQueue, type ProgressChange, type ProgressQueue } from './progressQueue';
import { currentSession, useSession } from './session';

// Practice progress (docs/plan/04-progress-core.md). Each item has progress/{uid}/items/{key};
// summaries/{uid} holds every item's percentage for overviews. Both are written together in one
// batch, at most every 30 s per item (progressQueue.ts). Guests' progress stays in the browser
// (guestProgress.ts) in the same shape.

/** Guests, and visitors of public live sessions (step 39), keep their progress in the browser. */
function isGuest(uid: string) {
  const session = currentSession();
  return session.status === 'signedIn' && !!(session.guest || session.visitor) && session.user.uid === uid;
}

const fromLocal = (local: LocalSummary): Summary => ({
  items: Object.fromEntries(Object.entries(local.items).map(([key, { lastActiveAt, ...entry }]) => [key, { ...entry, lastActiveAt: Timestamp.fromMillis(lastActiveAt) }])),
  totalTimeSec: local.totalTimeSec,
  batches: [],
  game: local.game,
  ...(local.lastActiveAt ? { lastActiveAt: new Date(local.lastActiveAt) } : {}),
});

// ---- The signed-in student's summary, shared by every view ----

type SummaryState = { uid: string; summary: Summary; loaded: boolean };
let state: SummaryState | undefined;
let stopSummary: Unsubscribe | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function watchSummary(uid: string) {
  if (state?.uid === uid) return;
  stopSummary?.();
  if (isGuest(uid)) {
    stopSummary = undefined;
    setLocal(uid, readLocalSummary(uid));
    return;
  }
  state = { uid, summary: EMPTY_SUMMARY, loaded: false };
  stopSummary = onSnapshot(
    doc(firebase().db, 'summaries', uid),
    (snap) => {
      state = { uid, summary: parseSummary(snap.data()), loaded: true };
      emit();
    },
    () => {
      summaryFailed = uid;
      emit();
    },
  );
  emit();
}

let summaryFailed: string | undefined;

function setLocal(uid: string, local: LocalSummary) {
  state = { uid, summary: fromLocal(local), loaded: true };
  emit();
}

/** The student's summary once it has loaded (from Firestore or its local copy); undefined if it can't be read. */
function loadedSummary(uid: string): Promise<Summary | undefined> {
  watchSummary(uid);
  return new Promise((resolve) => {
    const check = () => {
      if (state?.uid === uid && state.loaded) resolve(state.summary);
      else if (summaryFailed === uid || state?.uid !== uid) resolve(undefined);
      else return false;
      listeners.delete(check);
      return true;
    };
    if (!check()) listeners.add(check);
  });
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
    () => (snapshot && snapshot.uid === uid ? { loaded: snapshot.loaded, summary: snapshot.summary } : { loaded: !uid, summary: EMPTY_SUMMARY }),
    [snapshot, uid],
  );
}

// ---- Writing ----

/** Items known to exist in Firestore, so updates don't overwrite their openedAt. */
const knownItems = new Set<string>();

async function writeProgress(uid: string, key: string, type: string, change: ProgressChange) {
  if (isGuest(uid)) {
    setLocal(uid, writeLocal(uid, key, type, change));
    return;
  }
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

  const game = change.game || completedAt ? await gameFields(uid, key, change, completedAt !== undefined && completedAt !== null) : undefined;

  const fields = {
    ...(change.percent !== undefined ? { percent: Math.max(0, Math.min(100, Math.round(change.percent))) } : {}),
    ...(change.score !== undefined ? { score: change.score } : {}),
    ...(change.maxScore !== undefined ? { maxScore: change.maxScore } : {}),
  };

  // Whether the item exists is a guess when offline (the read fails or comes from an empty
  // cache): if the server refuses the write, the other kind goes through. The batch is atomic,
  // so nothing is counted twice.
  const send = (asExisting: boolean) => {
    const batch = writeBatch(db);
    if (asExisting) {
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
            ...(!asExisting && change.completed === undefined ? { completed: false, percent: fields.percent ?? 0 } : {}),
            ...(change.nextDueAt !== undefined ? { nextDueAt: change.nextDueAt } : {}),
            timeSpentSec: increment(addTime),
            lastActiveAt: serverTimestamp(),
          },
        },
        lastActiveAt: serverTimestamp(),
        totalTimeSec: increment(addTime),
        ...(game ? { game } : {}),
      },
      { merge: true },
    );
    return batch.commit();
  };
  await send(exists).catch((err: unknown) => {
    if ((err as { code?: string }).code !== 'permission-denied') throw err;
    return send(!exists);
  });
  knownItems.add(`${uid}/${key}`);
}

/**
 * The summary's game fields after a practice action (merged into summaries/{uid}.game): streak
 * days, XP (capped per item and day), topic tallies and live sessions. Computed from the loaded
 * summary, so a write before it has loaded can't reset the streak.
 */
async function gameFields(uid: string, key: string, change: ProgressChange, completedNow: boolean) {
  const summary = await loadedSummary(uid);
  if (!summary) return undefined;
  const before = summary.game;
  const { game: after, gained } = applyPractice(before, key, change.game ?? {}, completedNow, Date.now());
  const dropped = Object.keys(before.cap).filter((k) => !(k in after.cap));
  return {
    ...(gained ? { xp: increment(gained) } : {}),
    ...(after.days !== before.days ? { days: after.days, best: after.best } : {}),
    cap: { ...Object.fromEntries(dropped.map((k) => [k, deleteField()])), ...(gained ? { [key]: after.cap[key] } : {}) },
    ...(change.game?.topics ? { topics: Object.fromEntries(Object.keys(change.game.topics).map((t) => [t, after.topics[t]])) } : {}),
    ...(change.game?.live ? { live: Object.fromEntries(change.game.live.map((id) => [id, after.live[id]])) } : {}),
    ...(change.game?.games ? { games: Object.fromEntries(Object.keys(change.game.games).map((id) => [id, after.games[id]])) } : {}),
  };
}

/**
 * Forgets deleted items (step 41): their progress documents and summary lines, or a guest's
 * browser copy. XP, streaks and badges earned with them stay. Fails when the summary can't be read.
 */
export async function forgetProgress(uid: string, keys: readonly string[]) {
  if (isGuest(uid)) {
    setLocal(uid, forgetLocalItems(uid, keys));
    return;
  }
  const summary = await loadedSummary(uid);
  if (!summary) throw new Error('summary not readable');
  const present = keys.filter((key) => key in summary.items);
  if (!present.length) return;
  const { db } = firebase();
  // A batch write holds at most 500 operations: the items with their summary entries in parts.
  for (let i = 0; i < present.length; i += 400) {
    const part = present.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const key of part) batch.delete(doc(db, 'progress', uid, 'items', key));
    const [first, ...rest] = part.map((key) => new FieldPath('items', key));
    batch.update(doc(db, 'summaries', uid), first!, deleteField(), ...rest.flatMap((path) => [path, deleteField()]));
    await batch.commit();
    part.forEach((key) => knownItems.delete(`${uid}/${key}`));
  }
}

/** Stores badges as earned (summaries/{uid}.game.badges), with the time they were first seen. */
export async function saveBadges(uid: string, ids: readonly string[]) {
  if (!ids.length) return;
  if (isGuest(uid)) {
    setLocal(uid, saveLocalBadges(uid, ids));
    return;
  }
  const now = Date.now();
  await setDoc(doc(firebase().db, 'summaries', uid), { game: { badges: Object.fromEntries(ids.map((id) => [id, now])) } }, { merge: true });
}

let queue: { uid: string; queue: ProgressQueue } | undefined;

function queueFor(uid: string): ProgressQueue {
  if (queue?.uid !== uid) {
    void queue?.queue.flushAll();
    queue = { uid, queue: createProgressQueue({ write: (key, type, change) => writeProgress(uid, key, type, change) }) };
  }
  return queue.queue;
}

/** Writes every pending change now (before a guest's progress moves to an account). */
export const flushProgress = async () => {
  await queue?.queue.flushAll();
};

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
  const guest = session.status === 'signedIn' && !!(session.guest || session.visitor);
  const [state, setState] = useState<{ id: string; details: Record<string, unknown> }>();
  const id = `${uid}/${key}`;
  const local = useMemo(() => (guest && uid ? readLocalDetails(uid, key) : undefined), [guest, uid, key]);
  useEffect(() => {
    if (!uid || guest) return;
    let cancelled = false;
    getDoc(doc(firebase().db, 'progress', uid, 'items', key))
      .then((snap) => (snap.data()?.details as Record<string, unknown> | undefined) ?? {})
      .catch(() => ({}))
      .then((details) => !cancelled && setState({ id, details }));
    return () => {
      cancelled = true;
    };
  }, [uid, key, id, guest]);
  if (!uid) return { loaded: session.status !== 'loading', details: {} };
  if (local) return { loaded: true, details: local };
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

/**
 * Several items' details, entry by entry, from the account and this browser's copy (read only,
 * like useCachedDetails); undefined while loading. For overviews such as the Today page.
 */
export function useCachedDetailsOf<T extends Stamped>(keys: readonly string[], schema: z.ZodType<T>): Record<string, Record<string, T>> | undefined {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const guest = session.status === 'signedIn' && !!(session.guest || session.visitor);
  const id = `${uid}|${keys.join(',')}`;
  const [state, setState] = useState<{ id: string; values: Record<string, Record<string, T>> }>();
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    const list = id.slice(id.indexOf('|') + 1).split(',').filter(Boolean);
    void Promise.all(
      list.map((key) =>
        (guest ? Promise.resolve(readLocalDetails(uid, key)) : getDoc(doc(firebase().db, 'progress', uid, 'items', key)).then((snap) => snap.data()?.details as Record<string, unknown> | undefined))
          .catch(() => undefined)
          .then((details) => [key, mergeNewest(parseEntries(details, schema), readCache(uid, key, schema))] as const),
      ),
    ).then((entries) => !cancelled && setState({ id, values: Object.fromEntries(entries) }));
    return () => {
      cancelled = true;
    };
  }, [uid, id, schema, guest]);
  if (!uid) return {};
  return state?.id === id ? state.values : undefined;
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

/** For account deletion: the uid whose queue must not write any more. */
export function stopProgressFor(uid: string) {
  if (queue?.uid === uid) queue = undefined;
  if (state?.uid === uid) {
    stopSummary?.();
    stopSummary = undefined;
    state = undefined;
  }
}

