import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { unseenAnswers } from '../../data/reportModel';
import { useSession } from '../../data/session';
import { readStored, writeStored } from '../../lib/storage';

// When the user last looked at their reports (per browser), so answers since then stand out in
// the account menu. Light: the shell uses it.

const storageKey = (uid: string) => `reports.seenAt.${uid}`;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markReportsSeen(uid: string) {
  writeStored(storageKey(uid), Date.now());
  listeners.forEach((l) => l());
}

export function useReportsSeenAt(uid: string | undefined): number {
  return useSyncExternalStore(subscribe, () => (uid ? (readStored(storageKey(uid), z.number()) ?? 0) : 0));
}

/** How many of the user's reports were answered since they last looked. */
export function useUnseenAnswers(): number {
  const session = useSession();
  const signedIn = session.status === 'signedIn' ? session : undefined;
  const seenAt = useReportsSeenAt(signedIn?.user.uid);
  return signedIn?.reports ? unseenAnswers(signedIn.reports, seenAt).length : 0;
}
