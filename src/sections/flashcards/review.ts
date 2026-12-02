import { useCallback, useMemo, useState } from 'react';
import { z } from 'zod';
import type { CardsItem } from '../../content/cards/model';
import { useActiveTime, useItemDetails, useItemProgress } from '../../data/progress';
import { useSession } from '../../data/session';
import { readStored, writeStored } from '../../lib/storage';
import { loadMyStates, saveMyState } from './local';
import { cardStateSchema, learnedPercent, mergeStates, packStats, parseStates, type CardState, type CardStates } from './srs';

// Where a pack's review state lives: library packs in the student's progress
// (progress/{uid}/items/cards:<id>, details = one state per card), own packs in the browser.

export interface ReviewStore {
  loaded: boolean;
  states: CardStates;
  /** Saves a card's new state, stamped with the time of the change. */
  update: (cardId: string, state: CardState) => void;
}

export const allCardIds = (item: CardsItem) => item.subtopics.flatMap((s) => s.cards.map((c) => c.id));

const cacheKey = (uid: string, key: string) => `cardCache.${uid}.${key}`;

/**
 * A library pack: states from the progress document, changes reported through the progress queue
 * (written at most every 30 s). Each change is also kept in this browser at once, so a reload or
 * going offline loses nothing; the newer copy of each card wins.
 */
export function useLibraryReview(item: CardsItem): ReviewStore {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : 'local';
  const stored = useItemDetails(item.key);
  const { report } = useItemProgress(item.key, 'cards');
  useActiveTime((seconds) => report({ addTimeSec: seconds }));
  const [cached] = useState(() => readStored(cacheKey(uid, item.key), z.record(z.string(), cardStateSchema)) ?? {});
  const [changes, setChanges] = useState<CardStates>({});
  const states = useMemo(() => ({ ...mergeStates(parseStates(stored.details), cached), ...changes }), [stored.details, cached, changes]);
  const ids = useMemo(() => allCardIds(item), [item]);

  const update = useCallback(
    (cardId: string, change: CardState) => {
      const state = { ...change, u: Date.now() };
      setChanges((c) => ({ ...c, [cardId]: state }));
      const cache = readStored(cacheKey(uid, item.key), z.record(z.string(), cardStateSchema)) ?? {};
      writeStored(cacheKey(uid, item.key), { ...cache, [cardId]: state });
      const stats = packStats(ids, { ...states, [cardId]: state }, Date.now());
      // The whole card state each time: pending changes are merged per card, not per field.
      report({ details: { [cardId]: state }, percent: learnedPercent(stats), completed: stats.total > 0 && stats.learned === stats.total });
    },
    [ids, states, report, uid, item.key],
  );
  return { loaded: stored.loaded, states, update };
}

/** A student's own pack: states in this browser. */
export function useOwnReview(packId: string): ReviewStore {
  const [states, setStates] = useState(() => loadMyStates(packId));
  const update = useCallback(
    (cardId: string, change: CardState) => {
      const state = { ...change, u: Date.now() };
      saveMyState(packId, cardId, state);
      setStates((s) => ({ ...s, [cardId]: state }));
    },
    [packId],
  );
  return { loaded: true, states, update };
}
