import { useSyncExternalStore } from 'react';
import { firebaseEnabled } from './config';
import type { Assignment } from './assignmentModel';
import type { LiveNotice } from './liveModel';
import type { Report } from './reportModel';
import type { Submission, Task } from './taskModel';
import type { Batch, Profile } from './schemas';

// The signed-in user, their profile, role and batches. This module is light; the Firebase part
// (sessionFirebase.ts) is loaded on first use, so Firebase isn't in the initial download.

export type Role = 'student' | 'instructor';

export interface SessionUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  /** Signs in with a password (false for accounts created with GitHub). */
  hasPassword: boolean;
  displayName: string;
  /** The linked GitHub account; instructors are recognised by its numeric id. */
  github?: { id: string; name: string };
}

/** A guest (step 17): signed in anonymously, in one batch under an alias; practice stays in the browser. */
export interface GuestInfo {
  alias: string;
  batchId: string;
  /** The guest document is gone (removed by an instructor, or the batch archived): batch activities are over. */
  ended?: boolean;
}

export type SignedInSession = {
  status: 'signedIn';
  user: SessionUser;
  /** Set for guests; they have no profile, reports or further batches. */
  guest?: GuestInfo;
  /** Set for visitors of a public live session (step 39): anonymous, in that session only. */
  visitor?: { sessionId: string; alias: string };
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
  /** Assignments (step 35) of the student's batches; undefined while loading. */
  tasks?: Task[];
  /** The student's submissions (their own and their groups'); undefined while loading. */
  submissions?: Submission[];
  /** Peer reviews the student was given, per task. */
  peerReviews?: { batchId: string; taskId: string; targets: string[] }[];
  /** Peer reviews the student has written, as "<batchId>/<taskId>/<submissionId>". */
  peerWritten?: string[];
  /** Instructors: submissions to the assignments they own that wait for review. */
  toReview?: number;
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
