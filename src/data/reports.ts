import { collection, deleteDoc, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc, where, writeBatch, limit as take, type QuerySnapshot } from 'firebase/firestore';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { useLive, type Live } from './live';
import { nextLimit, type Report, type ReportCategory, type ReportStatus } from './reportModel';
import { parseReport } from './schemas';
import { currentSession } from './session';

// Problem reports (reports/{id}); see firestore.rules. The reporter's own list and the
// instructors' count of open reports come with the session (sessionFirebase.ts).

export interface ReportInput {
  contentKey: string;
  itemId: string;
  excerpt: string;
  category: ReportCategory;
  message: string;
  version: string;
}

const reports = () => collection(firebase().db, 'reports');

const parseAll = (snap: QuerySnapshot) => snap.docs.flatMap((d) => parseReport(d.id, d.data({ serverTimestamps: 'estimate' })) ?? []);

/**
 * Sends a report and moves the reporter's rate-limit counter in the same transaction (the rules
 * accept one only with the other). Throws `reportLimit` after 10 reports in 24 hours.
 */
export const createReport = (input: ReportInput) =>
  guarded(async () => {
    const session = currentSession();
    if (session.status !== 'signedIn') throw new AppError('unknown');
    const { uid } = session.user;
    const displayName = (session.profile?.displayName || session.user.displayName || 'Student').slice(0, 60);
    const { db } = firebase();
    const limitRef = doc(db, 'users', uid, 'limits', 'reports');
    const ref = doc(reports());
    await runTransaction(db, async (tx) => {
      const current = (await tx.get(limitRef)).data();
      const next = nextLimit(current && { windowStart: current.windowStart.toMillis(), count: current.count }, Date.now());
      if (!next) throw new AppError('reportLimit');
      tx.set(ref, {
        ...input,
        excerpt: input.excerpt.slice(0, 300),
        message: input.message.trim().slice(0, 1000),
        uid,
        displayName,
        createdAt: serverTimestamp(),
        status: 'open',
        reply: null,
        updatedAt: serverTimestamp(),
      });
      tx.set(limitRef, next.fresh ? { windowStart: serverTimestamp(), count: 1, last: ref.id } : { windowStart: current!.windowStart, count: next.count, last: ref.id });
    });
  });

/** Instructors: sets the status and the reply the reporter sees. */
export const answerReport = (id: string, status: ReportStatus, reply: string) =>
  guarded(() => updateDoc(doc(reports(), id), { status, reply: reply.trim() ? reply.trim().slice(0, 1000) : null, updatedAt: serverTimestamp() }));

/** Instructors: removes an answered report (the reporter no longer sees it either). */
export const deleteReport = (id: string) => guarded(() => deleteDoc(doc(reports(), id)));

/** Instructors: the pull request that answers these reports (step 26: they are fixed once it is merged). */
export const linkReportsToPull = (ids: readonly string[], pull: number) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    for (const id of ids) batch.update(doc(reports(), id), { pull, updatedAt: serverTimestamp() });
    await batch.commit();
  });

/**
 * Instructors: a pull request was merged (the reports are fixed, with `reply` where they had
 * none) or closed without merging (they stay open and forget it).
 */
export const settlePull = (pending: readonly Pick<Report, 'id' | 'reply'>[], merged: boolean, reply: string) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    for (const r of pending) {
      batch.update(doc(reports(), r.id), merged ? { status: 'fixed', reply: r.reply ?? reply, updatedAt: serverTimestamp() } : { pull: null, updatedAt: serverTimestamp() });
    }
    await batch.commit();
  });

/** Instructors: open reports, or the last 100 answered ones. */
export function useReportInbox(show: 'open' | 'answered'): Live<Report[]> {
  return useLive<Report[]>(
    (next, fail) =>
      onSnapshot(
        show === 'open' ? query(reports(), where('status', '==', 'open')) : query(reports(), orderBy('updatedAt', 'desc'), take(100)),
        (snap) => next(parseAll(snap).filter((r) => (show === 'open') === (r.status === 'open'))),
        fail,
      ),
    [show],
  );
}

/** For the session: the student's 30 most recently changed reports. */
export function watchMyReports(uid: string, next: (reports: Report[]) => void) {
  return onSnapshot(query(reports(), where('uid', '==', uid), orderBy('updatedAt', 'desc'), take(30)), (snap) => next(parseAll(snap)), () => undefined);
}

/** For the session: how many reports are open (instructors). */
export function watchOpenReports(next: (count: number) => void) {
  return onSnapshot(query(reports(), where('status', '==', 'open')), (snap) => next(snap.size), () => undefined);
}
