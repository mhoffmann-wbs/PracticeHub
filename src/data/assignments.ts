import { collection, collectionGroup, doc, onSnapshot, query, serverTimestamp, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import type { QuestionStats } from '../content/quiz/results';
import type { Assignment, ReleaseResults, TimedAssignment } from './assignmentModel';
import { attemptSchema, type Attempt } from './attempts';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { useLive, type Live } from './live';
import { parseAssignment, publishedResultsSchema, type PublishedResults } from './schemas';
import { currentSession } from './session';

// Assignments: content shared with a batch (batches/{batchId}/assignments/{id}); see
// firestore.rules. Students get theirs through the session (sessionFirebase.ts).

export type AssignmentInput =
  | { kind: 'share'; dueAt: number | null }
  | { kind: 'timed'; opensAt: number; closesAt: number; durationMin: number | null; releaseResults: ReleaseResults; singleAttempt: boolean };

const ts = (millis: number | null) => (millis === null ? null : Timestamp.fromMillis(millis));

const fields = (input: AssignmentInput) =>
  input.kind === 'share'
    ? { kind: 'share', dueAt: ts(input.dueAt) }
    : {
        kind: 'timed',
        dueAt: null,
        opensAt: ts(input.opensAt),
        closesAt: ts(input.closesAt),
        durationMin: input.durationMin,
        releaseResults: input.releaseResults,
        singleAttempt: input.singleAttempt,
      };

function myUid() {
  const session = currentSession();
  if (session.status !== 'signedIn') throw new AppError('unknown');
  return session.user.uid;
}

const assignmentsOf = (batchId: string) => collection(firebase().db, 'batches', batchId, 'assignments');
const resultsRef = (a: Assignment) => doc(firebase().db, 'batches', a.batchId, 'assignments', a.id, 'results', 'summary');

/** Shares one item with several batches (one assignment each). */
export const createAssignments = (contentKey: string, batchIds: readonly string[], input: AssignmentInput) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    const createdBy = myUid();
    for (const batchId of batchIds) {
      batch.set(doc(assignmentsOf(batchId)), {
        contentKey,
        ...fields(input),
        ...(input.kind === 'timed' ? { released: false } : {}),
        createdBy,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  });

/** Shares several items with one batch at once (plain shares without a due date). */
export const shareWithBatch = (batchId: string, contentKeys: readonly string[]) =>
  guarded(async () => {
    const createdBy = myUid();
    // A write batch takes at most 500 writes.
    for (let i = 0; i < contentKeys.length; i += 450) {
      const batch = writeBatch(firebase().db);
      for (const contentKey of contentKeys.slice(i, i + 450)) {
        batch.set(doc(assignmentsOf(batchId)), { contentKey, ...fields({ kind: 'share', dueAt: null }), createdBy, createdAt: serverTimestamp() });
      }
      await batch.commit();
    }
  });

/** Changes dates and settings; the item and the kind stay. */
export const updateAssignment = (a: Assignment, input: AssignmentInput) =>
  guarded(() => updateDoc(doc(assignmentsOf(a.batchId), a.id), { ...fields(input), kind: a.kind }));

export const deleteAssignment = (a: Assignment) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    batch.delete(resultsRef(a));
    batch.delete(doc(assignmentsOf(a.batchId), a.id));
    await batch.commit();
  });

/** Publishes the batch's answer distribution and releases `manual` results. */
export const publishResults = (a: TimedAssignment, results: { students: number; questions: Record<string, QuestionStats> }) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    batch.set(resultsRef(a), { ...results, updatedAt: serverTimestamp() });
    if (!a.released) batch.update(doc(assignmentsOf(a.batchId), a.id), { released: true });
    await batch.commit();
  });

export const withdrawResults = (a: TimedAssignment) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    batch.delete(resultsRef(a));
    batch.update(doc(assignmentsOf(a.batchId), a.id), { released: false });
    await batch.commit();
  });

const byDue = (a: Assignment, b: Assignment) => (a.kind === 'timed' ? a.closesAt : (a.dueAt ?? Infinity)) - (b.kind === 'timed' ? b.closesAt : (b.dueAt ?? Infinity));

export function useBatchAssignments(batchId: string): Live<Assignment[]> {
  return useLive<Assignment[]>(
    (next, fail) => onSnapshot(assignmentsOf(batchId), (snap) => next(snap.docs.flatMap((d) => parseAssignment(d.id, batchId, d.data()) ?? []).sort(byDue)), fail),
    [batchId],
  );
}

/** Every batch's assignments (instructors), e.g. to show where an item is shared. */
export function useAllAssignments(): Live<Assignment[]> {
  return useLive<Assignment[]>(
    (next, fail) =>
      onSnapshot(
        collectionGroup(firebase().db, 'assignments'),
        (snap) => next(snap.docs.flatMap((d) => (d.ref.parent.parent ? (parseAssignment(d.id, d.ref.parent.parent.id, d.data()) ?? []) : [])).sort(byDue)),
        fail,
      ),
    [],
  );
}

/** What the instructor published for the batch (null until then). */
export function usePublishedResults(a: Assignment | undefined): Live<PublishedResults | null> {
  return useLive<PublishedResults | null>(
    a &&
      ((next, fail) =>
        onSnapshot(
          resultsRef(a),
          (snap) => {
            const parsed = publishedResultsSchema.safeParse(snap.data());
            next(parsed.success ? parsed.data : null);
          },
          fail,
        )),
    [a?.batchId, a?.id],
  );
}

/** All submissions to a timed assignment (instructors). Assignment ids are unique per batch only. */
export function useAssignmentAttempts(a: TimedAssignment): Live<Attempt[]> {
  return useLive<Attempt[]>(
    (next, fail) =>
      onSnapshot(
        query(collection(firebase().db, 'attempts'), where('batchId', '==', a.batchId), where('assignmentId', '==', a.id)),
        (snap) =>
          next(
            snap.docs.flatMap((d) => {
              const parsed = attemptSchema.safeParse(d.data());
              return parsed.success ? [{ ...parsed.data, id: d.id }] : [];
            }),
          ),
        fail,
      ),
    [a.batchId, a.id],
  );
}
