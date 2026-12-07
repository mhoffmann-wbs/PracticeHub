import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import type { TimedAssignment } from './assignmentModel';
import { guarded } from './errors';
import { firebase } from './firebase';
import { currentSession, useSession } from './session';

// Submitted quiz attempts (attempts/{id}); see firestore.rules. Attempts at the student's own
// quizzes stay in the browser (src/sections/quizzes/local.ts), and so do guests' self-paced
// attempts (step 17; their timed and live attempts are stored like everyone's).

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
  /** Live quizzes with confidence bets (step 29): the bet per question. */
  bets: z.record(z.string(), z.number()).optional(),
  /** Live games (step 27): the player's team and how it did. */
  game: z.object({ mode: z.string(), team: z.string(), teamName: z.string(), teamRank: z.number(), teamPoints: z.number(), won: z.boolean() }).optional(),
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

// ---- Guests' self-paced attempts, in the browser ----

const localAttemptSchema = attemptSchema.extend({ id: z.string(), startedAt: z.number(), submittedAt: z.number() });
const localKey = (uid: string) => `guestAttempts.${uid}`;
const LOCAL_PREFIX = 'local-';

function guestUid(): string | undefined {
  const session = currentSession();
  return session.status === 'signedIn' && session.guest ? session.user.uid : undefined;
}

function readLocalAttempts(uid: string): Attempt[] {
  return (readStored(localKey(uid), z.array(localAttemptSchema)) ?? []).map((a) => ({ ...a, startedAt: Timestamp.fromMillis(a.startedAt), submittedAt: Timestamp.fromMillis(a.submittedAt) }));
}

/** A guest's self-paced attempts as stored (times in ms), for moving them to an account. */
export const readStoredGuestAttempts = (uid: string) => readStored(localKey(uid), z.array(localAttemptSchema)) ?? [];

const localListeners = new Set<() => void>();

function saveLocalAttempt(uid: string, attempt: NewAttempt): string {
  const id = `${LOCAL_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const stored = readStored(localKey(uid), z.array(localAttemptSchema)) ?? [];
  const now = Date.now();
  writeStored(localKey(uid), [...stored, { ...attempt, id, uid, mode: 'self', startedAt: Math.min(attempt.startedAt.getTime(), now), submittedAt: now }]);
  localListeners.forEach((l) => l());
  return id;
}

/**
 * Deletes the user's attempts at deleted items (step 41): a guest's in the browser, and every one
 * in Firestore the rules let them delete (a timed one once its assignment is gone). Returns
 * whether all of them went.
 */
export async function forgetMyAttempts(uid: string, keys: readonly string[]): Promise<boolean> {
  const stored = readStored(localKey(uid), z.array(localAttemptSchema));
  if (stored?.some((a) => keys.includes(a.contentKey))) {
    writeStored(localKey(uid), stored.filter((a) => !keys.includes(a.contentKey)));
    localListeners.forEach((l) => l());
  }
  const snap = await getDocs(query(collection(firebase().db, 'attempts'), where('uid', '==', uid)));
  const results = await Promise.allSettled(snap.docs.filter((d) => keys.includes(String(d.get('contentKey')))).map((d) => deleteDoc(d.ref)));
  return results.every((r) => r.status === 'fulfilled');
}

/** Saves a submitted self-paced attempt; returns its id. */
export const saveAttempt = (attempt: NewAttempt) =>
  guarded(async () => {
    const guest = guestUid();
    if (guest) return saveLocalAttempt(guest, attempt);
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
  const guest = session.status === 'signedIn' && !!session.guest;
  const [state, setState] = useState<{ uid?: string; attempts: Attempt[] }>({ attempts: [] });
  const [local, setLocal] = useState<Attempt[]>([]);
  useEffect(() => {
    if (!uid || !guest) return;
    const load = () => setLocal(readLocalAttempts(uid));
    load();
    localListeners.add(load);
    return () => {
      localListeners.delete(load);
    };
  }, [uid, guest]);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(collection(firebase().db, 'attempts'), where('uid', '==', uid)),
      (snap) => setState({ uid, attempts: snap.docs.flatMap((d) => parse(d.id, d.data()) ?? []) }),
      () => setState({ uid, attempts: [] }),
    );
  }, [uid]);
  const attempts = [...(state.uid === uid ? state.attempts : []), ...(guest ? local : [])]
    .filter((a) => !contentKey || a.contentKey === contentKey)
    .sort((a, b) => (b.submittedAt?.toMillis() ?? Infinity) - (a.submittedAt?.toMillis() ?? Infinity));
  return { loaded: !uid || state.uid === uid, attempts };
}

export async function getAttempt(id: string): Promise<Attempt | undefined> {
  const guest = guestUid();
  if (id.startsWith(LOCAL_PREFIX)) return guest ? readLocalAttempts(guest).find((a) => a.id === id) : undefined;
  const snap = await getDoc(doc(firebase().db, 'attempts', id));
  return snap.exists() ? parse(snap.id, snap.data()) : undefined;
}
