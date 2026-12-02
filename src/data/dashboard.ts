import { collection, doc, getCountFromServer, getDoc, getDocs, query, Timestamp, where, type Firestore } from 'firebase/firestore';
import { useState } from 'react';
import { z } from 'zod';
import { attemptSchema, type Attempt } from './attempts';
import { firebase } from './firebase';
import { useLive, type Live } from './live';
import type { Game } from './gameModel';
import { EMPTY_SUMMARY, parseSummary, type Summary } from './progressSchemas';
import { guestSchema, memberSchema, profileSchema, type Profile } from './schemas';

// Reads for the instructor dashboard (docs/plan/12-instructor-dashboard.md). The overview costs
// one read per student: their summaries are found by batch (summaries/{uid}.batches, kept up to
// date by each student's session) and checked against the member count (one read). Only when
// the two disagree are the members read too. Guests (step 17) are listed from their guest
// documents, without a summary. Drill-downs load item documents and attempts.

export interface BatchStudent {
  uid: string;
  name: string;
  summary: Summary;
  /** A guest (step 17), listed with an empty summary: their practice stays in their browser. */
  guest?: boolean;
}

export interface BatchStudents {
  students: BatchStudent[];
  /** Documents read to build this (Firestore bills every one). */
  reads: number;
}

const EMPTY: Summary = EMPTY_SUMMARY;

async function loadBatchStudents(db: Firestore, batchId: string): Promise<BatchStudents> {
  const [students, guests] = await Promise.all([loadMembers(db, batchId), getDocs(collection(db, 'batches', batchId, 'guests'))]);
  return {
    students: [
      ...students.students,
      ...guests.docs.flatMap((d) => {
        const guest = guestSchema.safeParse(d.data());
        return guest.success ? [{ uid: d.id, name: guest.data.alias, summary: EMPTY, guest: true }] : [];
      }),
    ],
    reads: students.reads + Math.max(1, guests.size),
  };
}

async function loadMembers(db: Firestore, batchId: string): Promise<BatchStudents> {
  const [summaries, count] = await Promise.all([
    getDocs(query(collection(db, 'summaries'), where('batches', 'array-contains', batchId))),
    getCountFromServer(collection(db, 'batches', batchId, 'members')),
  ]);
  // A query that returns nothing still costs one read; so does a count (up to 1,000 members).
  let reads = Math.max(1, summaries.size) + 1;
  const found = new Map(summaries.docs.map((d) => [d.id, parseSummary(d.data())]));
  const members = count.data().count;
  if (members === found.size) {
    const students = [...found].map(([uid, summary]) => ({ uid, name: summary.name ?? uid, summary }));
    return { students, reads };
  }
  // Someone hasn't synced their summary yet (or claims a batch they left): go by the members.
  const memberDocs = await getDocs(collection(db, 'batches', batchId, 'members'));
  reads += Math.max(1, memberDocs.size);
  const students = await Promise.all(
    memberDocs.docs.flatMap((d): Promise<BatchStudent>[] => {
      const member = memberSchema.safeParse(d.data());
      if (!member.success) return [];
      const { uid, displayName } = member.data;
      const known = found.get(uid);
      if (known) return [Promise.resolve({ uid, name: known.name ?? displayName, summary: known })];
      reads++;
      return [getDoc(doc(db, 'summaries', uid)).then((snap) => ({ uid, name: displayName, summary: snap.exists() ? parseSummary(snap.data()) : EMPTY }))];
    }),
  );
  return { students, reads };
}

/** Runs `load` once per change of `deps` or `reload()`; for reads that shouldn't stay live (each update would cost reads). */
function useLoad<T>(load: (() => Promise<T>) | undefined, deps: unknown[]): [Live<T>, () => void] {
  const [round, setRound] = useState(0);
  const live = useLive<T>(
    load
      ? (next, fail) => {
          let alive = true;
          load().then(
            (value) => alive && next(value),
            () => alive && fail(),
          );
          return () => {
            alive = false;
          };
        }
      : undefined,
    [...deps, round],
  );
  return [live, () => setRound((r) => r + 1)];
}

/** A batch's students with their summaries (one load; `reload` reads again). */
export const useBatchStudents = (batchId: string) => useLoad(() => loadBatchStudents(firebase().db, batchId), [batchId]);

// ---- Drill-downs ----

const progressDocSchema = z.object({
  contentKey: z.string(),
  type: z.string(),
  openedAt: z.instanceof(Timestamp).nullable(),
  lastActiveAt: z.instanceof(Timestamp).nullable(),
  completedAt: z.instanceof(Timestamp).nullable(),
  percent: z.number(),
  score: z.number().optional(),
  maxScore: z.number().optional(),
  timeSpentSec: z.number(),
  details: z.record(z.string(), z.unknown()),
});
export type ProgressDoc = z.infer<typeof progressDocSchema>;

const parseProgress = (data: unknown) => {
  const parsed = progressDocSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
};

const parseAttempts = (docs: { id: string; data: () => unknown }[]): Attempt[] =>
  docs.flatMap((d) => {
    const parsed = attemptSchema.safeParse(d.data());
    return parsed.success ? [{ ...parsed.data, id: d.id }] : [];
  });

/** In-queries take at most 30 values. */
const chunks = <T,>(values: readonly T[], size = 30): T[][] => Array.from({ length: Math.ceil(values.length / size) }, (_, i) => values.slice(i * size, (i + 1) * size));

export interface StudentDetail {
  profile?: Profile;
  /** For a guest of the batch (step 17): their alias. */
  guestAlias?: string;
  progress: ProgressDoc[];
  attempts: Attempt[];
  /** Streak days and best streak (XP isn't shown to instructors). */
  game: Game;
}

async function loadStudent(uid: string, batchId: string): Promise<StudentDetail> {
  const { db } = firebase();
  const [profile, progress, attempts, summary, guest] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(collection(db, 'progress', uid, 'items')),
    getDocs(query(collection(db, 'attempts'), where('uid', '==', uid))),
    getDoc(doc(db, 'summaries', uid)),
    getDoc(doc(db, 'batches', batchId, 'guests', uid)),
  ]);
  const parsedProfile = profileSchema.safeParse(profile.data());
  const parsedGuest = guestSchema.safeParse(guest.data());
  return {
    ...(parsedProfile.success ? { profile: parsedProfile.data } : {}),
    ...(parsedGuest.success ? { guestAlias: parsedGuest.data.alias } : {}),
    progress: progress.docs.flatMap((d) => parseProgress(d.data()) ?? []),
    attempts: parseAttempts(attempts.docs).sort((a, b) => (b.submittedAt?.toMillis() ?? 0) - (a.submittedAt?.toMillis() ?? 0)),
    game: parseSummary(summary.data()).game,
  };
}

/** One student's (or guest's) profile, item documents (with details), quiz attempts and streak. */
export const useStudentDetail = (uid: string, batchId: string) => useLoad(() => loadStudent(uid, batchId), [uid, batchId]);

export interface ItemDetail {
  /** The item document of each student who opened it, by uid. */
  progress: Record<string, ProgressDoc>;
  /** Quiz attempts of these students at the item, newest first. */
  attempts: Attempt[];
}

async function loadItem(contentKey: string, uids: readonly string[], withAttempts: boolean): Promise<ItemDetail> {
  const { db } = firebase();
  const [progress, attempts] = await Promise.all([
    Promise.all(uids.map((uid) => getDoc(doc(db, 'progress', uid, 'items', contentKey)).then((snap) => [uid, parseProgress(snap.data())] as const))),
    withAttempts
      ? Promise.all(chunks(uids).map((ids) => getDocs(query(collection(db, 'attempts'), where('contentKey', '==', contentKey), where('uid', 'in', ids))))).then((snaps) => snaps.flatMap((s) => parseAttempts(s.docs)))
      : Promise.resolve([]),
  ]);
  return {
    progress: Object.fromEntries(progress.flatMap(([uid, p]) => (p ? [[uid, p]] : []))),
    attempts: attempts.sort((a, b) => (b.submittedAt?.toMillis() ?? 0) - (a.submittedAt?.toMillis() ?? 0)),
  };
}

/** Every student's item document for one item, and (quizzes) their attempts at it. */
export const useItemDetail = (contentKey: string, uids: readonly string[], withAttempts: boolean) => useLoad(() => loadItem(contentKey, uids, withAttempts), [contentKey, uids.join(), withAttempts]);

/** Every quiz attempt of these students (weak topics by question). Loaded on request. */
export async function loadAttemptsOf(uids: readonly string[]): Promise<Attempt[]> {
  const { db } = firebase();
  const snaps = await Promise.all(chunks(uids).map((ids) => getDocs(query(collection(db, 'attempts'), where('uid', 'in', ids)))));
  return snaps.flatMap((s) => parseAttempts(s.docs));
}
