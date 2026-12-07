import { useEffect, useSyncExternalStore } from 'react';
import { catalogStore } from '../catalog/store';
import { pendingCleanup } from '../data/contentCleanupModel';
import type { Session } from '../data/session';

// After an item is deleted from the library, each browser cleans up what it and Firestore keep
// about it, once (docs/plan/41-deleting-content.md). The Firebase part loads only when the catalog
// lists deleted items this browser hasn't cleaned up yet.

let running: Promise<void> | undefined;

export function useContentCleanup(session: Session) {
  const state = useSyncExternalStore(catalogStore.subscribe, catalogStore.getState);
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const instructor = session.status === 'signedIn' && session.role === 'instructor';
  const deleted = state.status === 'ready' ? state.catalog.deleted.join(',') : '';

  useEffect(() => {
    if (!uid || !deleted || running) return;
    const keys = deleted.split(',');
    const pending = pendingCleanup(uid, keys, instructor);
    if (!pending.own.length && !pending.class.length) return;
    running = import('../data/contentCleanup')
      .then((m) => m.cleanUpDeletedContent(uid, keys, instructor))
      .catch(() => undefined)
      .finally(() => {
        running = undefined;
      });
  }, [uid, instructor, deleted]);
}
