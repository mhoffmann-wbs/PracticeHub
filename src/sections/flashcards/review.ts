import { useCallback, useMemo, useState } from 'react';
import type { CardsItem } from '../../content/cards/model';
import { XP } from '../../data/gameModel';
import { useActiveTime, useCachedDetails, useItemProgress } from '../../data/progress';
import { loadMyStates, saveMyState } from './local';
import { cardStateSchema, learnedPercent, nextDue, packStats, type CardState, type CardStates } from './srs';

// Where a pack's review state lives: library packs in the student's progress
// (progress/{uid}/items/cards:<id>, details = one state per card), own packs in the browser.

export interface ReviewStore {
  loaded: boolean;
  states: CardStates;
  /** Saves a card's new state, stamped with the time of the change. */
  update: (cardId: string, state: CardState) => void;
}

export const allCardIds = (item: CardsItem) => item.subtopics.flatMap((s) => s.cards.map((c) => c.id));

/**
 * A library pack: states from the progress document and this browser's copy (useCachedDetails),
 * changes reported through the progress queue (written at most every 30 s). Without `trackTime`
 * (several packs studied together) the time on the page isn't counted for the pack.
 */
export function useLibraryReview(item: CardsItem, { trackTime = true } = {}): ReviewStore {
  const { loaded, values: states, save } = useCachedDetails(item.key, cardStateSchema);
  const { report } = useItemProgress(item.key, 'cards');
  useActiveTime((seconds) => trackTime && report({ addTimeSec: seconds }));
  const ids = useMemo(() => allCardIds(item), [item]);

  const update = useCallback(
    (cardId: string, change: CardState) => {
      const state = save(cardId, change);
      const stats = packStats(ids, { ...states, [cardId]: state }, Date.now());
      // A rating adds a review; marking a card known while browsing doesn't count as practice.
      const rated = (state.v?.r ?? 0) > (states[cardId]?.v?.r ?? 0);
      report({
        details: { [cardId]: state },
        percent: learnedPercent(stats),
        completed: stats.total > 0 && stats.learned === stats.total,
        nextDueAt: nextDue(ids, { ...states, [cardId]: state }),
        ...(rated ? { game: { xp: XP.card } } : {}),
      });
    },
    [ids, states, report, save],
  );
  return { loaded, states, update };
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
