import { addDoc, collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import type { TimedAssignment } from './assignmentModel';
import { guarded } from './errors';
import { firebase } from './firebase';
import { useSession } from './session';

// Submitted quiz attempts (attempts/{id}); see firestore.rules. Attempts at the student's own
// quizzes stay in the browser (src/sections/quizzes/local.ts).

const resultSchema = z.object({ correct: z.boolean().optional(), points: z.number(), maxPoints: z.number(), answered: z.boolean(), scorable: z.boolean() });

export const attemptSchema = z.object({
  uid: z.string(),
  contentKey: z.string(),
  title: z.string(),
  mode: z.enum(['self', 'timed', 'live']),
  /** Timed attempts: the assignment they were submitted to. */
  batchId: z.string().optional(),
  assignmentId: z.string().optional(),
  /** Live attempts: the session, the points on its leaderboard and the rank. */
  sessionId: z.string().optional(),
  livePoints: z.number().optional(),
  rank: z.number().optional(),
  startedAt: z.instanceof(Timestamp),
  submittedAt: z.instanceof(Timestamp).nullable(),
  answers: z.record(z.string(), z.unknown()),
  results: z.record(z.string(), resultSchema),
  points: z.number(),
  maxPoints: z.number(),
  percent: z.number().nullable(),
  answered: z.number(),
  answerable: z.number(),
});
export type Attempt = z.infer<typeof attemptSchema> & { id: string };

export interface NewAttempt {
  contentKey: string;
  title: string;
  startedAt: Date;
  answers: Record<string, unknown>;
  results: Record<string, z.infer<typeof resultSchema>>;
  points: number;
  maxPoints: number;
  percent: number | null;
  answered: number;
  answerable: number;
}

/** Saves a submitted self-paced attempt; returns its id. */
export const saveAttempt = (attempt: NewAttempt) =>
  guarded(async () => {
    const { auth, db } = firebase();
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('not signed in');
    const ref = await addDoc(collection(db, 'attempts'), {
      ...attempt,
      uid,
      mode: 'self',
      startedAt: Timestamp.fromDate(new Date(Math.min(attempt.startedAt.getTime(), Date.now()))),
      submittedAt: serverTimestamp(),
    });
    return ref.id;
  });

/**
 * Saves a timed attempt. One-attempt assignments use a fixed id, so the rules reject a second
 * submission; they also reject submissions outside the window.
 */
export const saveTimedAttempt = (assignment: TimedAssignment, attempt: NewAttempt) =>
  guarded(async () => {
    const { auth, db } = firebase();
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('not signed in');
    const data = {
      ...attempt,
      uid,
      mode: 'timed',
      batchId: assignment.batchId,
      assignmentId: assignment.id,
      startedAt: Timestamp.fromMillis(Math.max(assignment.opensAt, Math.min(attempt.startedAt.getTime(), Date.now()))),
      submittedAt: serverTimestamp(),
    };
    if (!assignment.singleAttempt) return (await addDoc(collection(db, 'attempts'), data)).id;
    const ref = doc(db, 'attempts', `${assignment.id}_${uid}`);
    await setDoc(ref, data);
    return ref.id;
  });

const parse = (id: string, data: unknown): Attempt | undefined => {
  const parsed = attemptSchema.safeParse(data);
  return parsed.success ? { ...parsed.data, id } : undefined;
};

/** The signed-in student's attempts, newest first (optionally for one quiz). */
export function useMyAttempts(contentKey?: string): { loaded: boolean; attempts: Attempt[] } {
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const [state, setState] = useState<{ uid?: string; attempts: Attempt[] }>({ attempts: [] });
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(collection(firebase().db, 'attempts'), where('uid', '==', uid)),
      (snap) => setState({ uid, attempts: snap.docs.flatMap((d) => parse(d.id, d.data()) ?? []) }),
      () => setState({ uid, attempts: [] }),
    );
  }, [uid]);
  const attempts = (state.uid === uid ? state.attempts : [])
    .filter((a) => !contentKey || a.contentKey === contentKey)
    .sort((a, b) => (b.submittedAt?.toMillis() ?? Infinity) - (a.submittedAt?.toMillis() ?? Infinity));
  return { loaded: !uid || state.uid === uid, attempts };
}

export async function getAttempt(id: string): Promise<Attempt | undefined> {
  const snap = await getDoc(doc(firebase().db, 'attempts', id));
  return snap.exists() ? parse(snap.id, snap.data()) : undefined;
}
