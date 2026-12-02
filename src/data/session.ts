import { useSyncExternalStore } from 'react';
import { firebaseEnabled } from './config';
import type { Assignment } from './assignmentModel';
import type { LiveNotice } from './liveModel';
import type { Report } from './reportModel';
import type { Batch, Profile } from './schemas';

// The signed-in user, their profile, role and batches. This module is light; the Firebase part
// (sessionFirebase.ts) is loaded on first use, so Firebase isn't in the initial download.

export type Role = 'student' | 'instructor';

export interface SessionUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  /** The linked GitHub account; instructors are recognised by its numeric id. */
  github?: { id: string; name: string };
}

export type SignedInSession = {
  status: 'signedIn';
  user: SessionUser;
  profile?: Profile;
  role: Role;
  batches: Batch[];
  /** What the student's batches share with them; undefined while loading. */
  assignments?: Assignment[];
  /** Live sessions the student's batches are invited to. */
  live?: LiveNotice[];
  /** The user's own problem reports, most recently answered first; undefined while loading. */
  reports?: Report[];
  /** Instructors: how many reports are open. */
  openReports?: number;
};

export type Session =
  /** Firebase isn't configured: no accounts, everything is open. */
  | { status: 'disabled' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | SignedInSession;

let session: Session = firebaseEnabled ? { status: 'loading' } : { status: 'disabled' };
const listeners = new Set<() => void>();

/** For sessionFirebase.ts only. */
export function setSession(next: Session) {
  session = next;
  listeners.forEach((l) => l());
}

/** For sessionFirebase.ts only: changes parts of a signed-in session. */
export function patchSession(patch: Partial<SignedInSession>) {
  if (session.status === 'signedIn') setSession({ ...session, ...patch });
}

let started = false;

function start() {
  if (started || !firebaseEnabled) return;
  started = true;
  void import('./sessionFirebase').then((m) => m.startSession());
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => session);
}

export function currentSession(): Session {
  return session;
}
