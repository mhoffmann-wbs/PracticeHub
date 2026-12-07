import {
  Bytes,
  collection,
  collectionGroup,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { z } from 'zod';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { useLive, type Live } from './live';
import { currentSession } from './session';
import { CHECK_LANGUAGES, type SubmissionChecks, type TaskChecks } from './taskCheckModel';
import { metaOf, unzipFiles, zipFiles, type NamedFile } from './taskFiles';
import {
  assignPeerReviews,
  filesRound,
  nextStored,
  MAX_FEEDBACK,
  MAX_PEER_COMMENT,
  MAX_TEXT,
  membersOf,
  RATINGS,
  SUBMISSION_STATUSES,
  TASK_ANSWERS,
  TASK_STATUSES,
  type FileMeta,
  type PeerReview,
  type Rating,
  type Ratings,
  type Submission,
  type SubmissionRound,
  type Task,
  type TaskGroup,
} from './taskModel';

// Assignments (step 35): batches/{batchId}/tasks/{taskId} with the submissions, their files,
// earlier rounds, peer reviews and the instructors' ratings below it; see firestore.rules.
// Students get their tasks, submissions and peer reviews to write through the session.

const timestamp = z.instanceof(Timestamp).transform((t) => t.toMillis());
const fileMetaSchema = z.object({ name: z.string(), size: z.number() });
const groupSchema = z.object({ name: z.string(), members: z.array(z.string()) });

const taskSchema = z.object({
  title: z.string(),
  body: z.string(),
  dueAt: timestamp.nullable(),
  optional: z.boolean(),
  answer: z.enum(TASK_ANSWERS),
  accept: z.array(z.string()),
  showRating: z.boolean(),
  resources: z.array(z.string()),
  starter: fileMetaSchema.nullable(),
  owners: z.array(z.string()),
  groups: z.record(z.string(), groupSchema).nullable(),
  peerReview: z.number().int(),
  peerStarted: z.boolean(),
  filesDeletedAt: timestamp.nullable().default(null),
  status: z.enum(TASK_STATUSES),
  createdBy: z.string(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const submissionSchema = z.object({
  members: z.array(z.string()),
  round: z.number().int(),
  status: z.enum(SUBMISSION_STATUSES),
  text: z.string(),
  files: z.array(fileMetaSchema),
  submittedAt: timestamp.nullable(),
  submittedBy: z.string().nullable(),
  name: z.string(),
  dueAt: timestamp.nullable(),
  feedback: z.string().nullable(),
  rating: z.enum(RATINGS).nullable(),
  reviewedAt: timestamp.nullable(),
  updatedAt: timestamp,
  storedPrev: z.number().optional(),
  storedNow: z.number().optional(),
});

const roundSchema = z.object({
  round: z.number().int(),
  text: z.string(),
  files: z.array(fileMetaSchema),
  submittedAt: timestamp.nullable(),
  rating: z.enum(RATINGS).nullable(),
  feedback: z.string().nullable(),
  reviewedAt: timestamp.nullable(),
});

const ratingsSchema = z.object({ ratings: z.record(z.string(), z.object({ rating: z.enum(RATINGS), round: z.number().int() })) });
const peerSchema = z.object({ uid: z.string(), targets: z.array(z.string()) });
const peerReviewSchema = z.object({ comment: z.string(), updatedAt: timestamp });
const peerCopySchema = z.object({ text: z.string(), files: z.array(fileMetaSchema), round: z.number().int() });
const instructorSchema = z.object({ name: z.string() });
const bytesSchema = z.object({ data: z.custom<Bytes>((v) => v instanceof Bytes) });

const pythonCheckSchema = z.object({ id: z.string(), title: z.string(), code: z.string() });
const sqlCheckSchema = z.object({ id: z.string(), title: z.string(), statement: z.number().int(), solution: z.string(), ordered: z.boolean(), byName: z.boolean() });
const checksSchema = z.discriminatedUnion('language', [
  z.object({ language: z.literal(CHECK_LANGUAGES[0]), dataset: z.string().nullable(), packages: z.array(z.string()), checks: z.array(pythonCheckSchema) }),
  z.object({ language: z.literal(CHECK_LANGUAGES[1]), dataset: z.string().nullable(), checks: z.array(sqlCheckSchema) }),
]);
const checkResultSchema = z.object({
  id: z.string(),
  ok: z.boolean(),
  reason: z.enum(['passed', 'assert', 'error', 'columns', 'rows', 'noStatement', 'solutionError']),
  detail: z.string().optional(),
  expected: z.number().optional(),
  actual: z.number().optional(),
});
const submissionChecksSchema = z.object({
  round: z.number().int(),
  submittedAt: z.number(),
  version: z.string(),
  results: z.array(checkResultSchema),
  problem: z.enum(['noCode', 'codeError', 'timeout', 'failed']).optional(),
  problemDetail: z.string().optional(),
});
const checkResultsSchema = z.object({ results: z.record(z.string(), z.unknown()) });

const estimate = (snap: DocumentSnapshot) => snap.data({ serverTimestamps: 'estimate' });

/** batchId and taskId from a document below a task: batches/{b}/tasks/{t}/... */
function pathIds(snap: DocumentSnapshot | QueryDocumentSnapshot) {
  const parts = snap.ref.path.split('/');
  return { batchId: parts[1] ?? '', taskId: parts[3] ?? '' };
}

export function parseTask(snap: DocumentSnapshot): Task | undefined {
  const parsed = taskSchema.safeParse(estimate(snap));
  return parsed.success ? { ...parsed.data, id: snap.id, batchId: snap.ref.parent.parent!.id } : undefined;
}

export function parseSubmission(snap: DocumentSnapshot): Submission | undefined {
  const parsed = submissionSchema.safeParse(estimate(snap));
  return parsed.success ? { ...parsed.data, id: snap.id, ...pathIds(snap) } : undefined;
}

const db = () => firebase().db;
const taskRef = (batchId: string, taskId: string) => doc(db(), 'batches', batchId, 'tasks', taskId);
const tasksOf = (batchId: string) => collection(db(), 'batches', batchId, 'tasks');
const subsOf = (t: Pick<Task, 'batchId' | 'id'>) => collection(taskRef(t.batchId, t.id), 'submissions');
const subRef = (batchId: string, taskId: string, subId: string) => doc(taskRef(batchId, taskId), 'submissions', subId);
const filesRef = (batchId: string, taskId: string, subId: string, round: number) => doc(subRef(batchId, taskId, subId), 'files', `r${round}`);
const starterRef = (t: Pick<Task, 'batchId' | 'id'>) => doc(taskRef(t.batchId, t.id), 'files', 'starter');
const ratingsRef = (t: Pick<Task, 'batchId' | 'id'>) => doc(taskRef(t.batchId, t.id), 'private', 'ratings');
const checksRef = (t: Pick<Task, 'batchId' | 'id'>) => doc(taskRef(t.batchId, t.id), 'private', 'checks');
const checkResultsRef = (t: Pick<Task, 'batchId' | 'id'>) => doc(taskRef(t.batchId, t.id), 'private', 'checkResults');
const peerRef = (t: Pick<Task, 'batchId' | 'id'>, uid: string) => doc(taskRef(t.batchId, t.id), 'peers', uid);
/** What peer reviewers read of a submission: the answer, without names, feedback or rating. */
const peerCopyRef = (batchId: string, taskId: string, subId: string) => doc(subRef(batchId, taskId, subId), 'forPeers', 'answer');

function me() {
  const session = currentSession();
  if (session.status !== 'signedIn') throw new AppError('unknown');
  return { uid: session.user.uid, name: (session.profile?.displayName || session.user.displayName || 'Student').slice(0, 60) };
}

const ts = (ms: number | null) => (ms === null ? null : Timestamp.fromMillis(ms));
const asList = <T>(snaps: { docs: QueryDocumentSnapshot<DocumentData>[] }, parse: (s: DocumentSnapshot) => T | undefined) => snaps.docs.flatMap((d) => parse(d) ?? []);

// ---- Tasks ----

export interface TaskInput {
  batchId: string;
  title: string;
  body: string;
  dueAt: number | null;
  optional: boolean;
  answer: Task['answer'];
  accept: string[];
  showRating: boolean;
  resources: string[];
  owners: string[];
  groups: Record<string, TaskGroup> | null;
  peerReview: number;
  status: Task['status'];
  /** A new starter file, null to remove it, undefined to keep it. */
  starter?: NamedFile | null;
  /** Automatic checks (step 36): new ones, null to remove them, undefined to keep them. */
  checks?: TaskChecks | null;
}

const taskFields = (input: TaskInput) => ({
  title: input.title.trim().slice(0, 120),
  body: input.body.slice(0, 10_000),
  dueAt: ts(input.dueAt),
  optional: input.optional,
  answer: input.answer,
  accept: input.accept,
  showRating: input.showRating,
  resources: input.resources,
  owners: input.owners,
  groups: input.groups,
  peerReview: input.peerReview,
  status: input.status,
  updatedAt: serverTimestamp(),
});

/** Creates a task or changes one; returns its id. */
export const saveTask = (input: TaskInput, existing?: Task) =>
  guarded(async () => {
    const { uid } = me();
    const batch = writeBatch(db());
    const ref = existing ? taskRef(existing.batchId, existing.id) : doc(tasksOf(input.batchId));
    const target = { batchId: input.batchId, id: ref.id };
    const starter = input.starter === undefined ? (existing?.starter ?? null) : input.starter && metaOf([input.starter])[0];
    if (input.starter) batch.set(starterRef(target), { data: Bytes.fromUint8Array(zipFiles([input.starter])) });
    if (input.starter === null && existing?.starter) batch.delete(starterRef(target));
    if (input.checks) batch.set(checksRef(target), { ...input.checks, updatedAt: serverTimestamp() });
    if (input.checks === null && existing) batch.delete(checksRef(target));
    const owners = input.owners.includes(existing?.createdBy ?? uid) ? input.owners : [existing?.createdBy ?? uid, ...input.owners];
    if (existing) batch.update(ref, { ...taskFields({ ...input, owners }), starter });
    else batch.set(ref, { ...taskFields({ ...input, owners }), starter, peerStarted: false, createdBy: uid, createdAt: serverTimestamp() });
    await batch.commit();
    return ref.id;
  });

export const setTaskStatus = (t: Task, status: Task['status']) => guarded(() => setDoc(taskRef(t.batchId, t.id), { status, updatedAt: serverTimestamp() }, { merge: true }));

/** Drafts only: published tasks are archived, so submissions stay. */
export const deleteDraft = (t: Task) =>
  guarded(async () => {
    const batch = writeBatch(db());
    if (t.starter) batch.delete(starterRef(t));
    batch.delete(checksRef(t));
    batch.delete(taskRef(t.batchId, t.id));
    await batch.commit();
  });

/** A copy of `t` in another batch: a draft with a new due date, without groups and peer reviews handed out. */
export const copyTask = (t: Task, batchId: string, dueAt: number | null) =>
  guarded(async () => {
    const starter = t.starter ? await loadStarter(t) : null;
    const checks = parseChecks((await getDoc(checksRef(t))).data()) ?? undefined;
    return saveTask({ ...t, batchId, dueAt, groups: null, status: 'draft', starter, checks });
  });

export async function loadStarter(t: Task): Promise<NamedFile | null> {
  const snap = await getDoc(starterRef(t));
  const parsed = bytesSchema.safeParse(snap.data());
  return parsed.success ? (unzipFiles(parsed.data.data.toUint8Array())[0] ?? null) : null;
}

export function useTask(batchId: string, taskId: string): Live<Task | null> {
  return useLive<Task | null>((next, fail) => onSnapshot(taskRef(batchId, taskId), (snap) => next(parseTask(snap) ?? null), fail), [batchId, taskId]);
}

/** Instructors: every task (all batches), or those of one batch. */
export function useAllTasks(batchId?: string): Live<Task[]> {
  return useLive<Task[]>((next, fail) => onSnapshot(batchId ? tasksOf(batchId) : collectionGroup(db(), 'tasks'), (snap) => next(asList(snap, parseTask)), fail), [batchId]);
}

// ---- Submissions ----

/**
 * Hands in (or replaces) a submission. `files` undefined keeps the files of the current round;
 * an array replaces them (zipped into one document, TooLargeError above the limit).
 */
export const submit = (t: Task, subId: string, current: Submission | undefined, text: string, files: NamedFile[] | undefined) =>
  guarded(async () => {
    const { uid, name } = me();
    const round = current?.round ?? 1;
    // A new round that keeps the files: they move from the previous round's zip into this round's.
    const newRound = current?.status === 'reopened' && current.round > 1;
    const kept = !files && newRound && current.files.length ? await loadFiles(current, filesRound(current)) : undefined;
    const upload = files ?? kept;
    const zip = upload?.length ? zipFiles(upload) : undefined;
    const batch = writeBatch(db());
    const fileMeta: FileMeta[] = files ? metaOf(files) : (current?.files ?? []);
    const ref = subRef(t.batchId, t.id, subId);
    const stored = upload ? nextStored(current, zip?.length ?? 0) : {};
    const answer = { status: 'submitted', text: text.slice(0, MAX_TEXT), files: fileMeta, submittedAt: serverTimestamp(), submittedBy: uid, name, updatedAt: serverTimestamp(), ...stored };
    if (current) batch.update(ref, answer);
    else batch.set(ref, { ...answer, members: membersOf(t, subId), round, dueAt: null, feedback: null, rating: null, reviewedAt: null });
    const fRef = filesRef(t.batchId, t.id, subId, round);
    if (zip) batch.set(fRef, { data: Bytes.fromUint8Array(zip) });
    else if (files && current?.files.length && !newRound) batch.delete(fRef);
    if (t.peerReview > 0) batch.set(peerCopyRef(t.batchId, t.id, subId), { text: answer.text, files: fileMeta, round });
    await batch.commit();
  });

/**
 * Owners: deletes every submitted file of an archived task (all rounds) to free storage, and
 * notes when. Texts, ratings and feedback stay.
 */
export const deleteTaskFiles = (t: Task, subs: readonly Submission[]) =>
  guarded(async () => {
    const refs = subs.flatMap((s) => Array.from({ length: s.round }, (_, i) => filesRef(t.batchId, t.id, s.id, i + 1)));
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(db());
      refs.slice(i, i + 450).forEach((r) => batch.delete(r));
      await batch.commit();
    }
    await setDoc(taskRef(t.batchId, t.id), { filesDeletedAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
  });

export async function loadFiles(sub: Pick<Submission, 'batchId' | 'taskId' | 'id'>, round: number): Promise<NamedFile[]> {
  const snap = await getDoc(filesRef(sub.batchId, sub.taskId, sub.id, round));
  const parsed = bytesSchema.safeParse(snap.data());
  return parsed.success ? unzipFiles(parsed.data.data.toUint8Array()) : [];
}

export function useSubmission(batchId: string, taskId: string, subId: string | undefined): Live<Submission | null> {
  return useLive<Submission | null>(
    subId ? (next, fail) => onSnapshot(subRef(batchId, taskId, subId), (snap) => next(parseSubmission(snap) ?? null), fail) : undefined,
    [batchId, taskId, subId],
  );
}

/** Instructors: all submissions to a task. */
export function useSubmissions(t: Pick<Task, 'batchId' | 'id'>): Live<Submission[]> {
  return useLive<Submission[]>((next, fail) => onSnapshot(subsOf(t), (snap) => next(asList(snap, parseSubmission)), fail), [t.batchId, t.id]);
}

/** Instructors: every submission in every batch, read once (the storage estimate; one read per submission). */
export const loadAllSubmissions = () => guarded(async () => asList(await getDocs(collectionGroup(db(), 'submissions')), parseSubmission));

/** Instructors: submissions waiting for review, in every batch. */
export function usePendingSubmissions(): Live<Submission[]> {
  return useLive<Submission[]>((next, fail) => onSnapshot(pendingQuery(), (snap) => next(asList(snap, parseSubmission)), fail), []);
}

const pendingQuery = () => query(collectionGroup(db(), 'submissions'), where('status', '==', 'submitted'));

export function useRounds(sub: Pick<Submission, 'batchId' | 'taskId' | 'id'> | undefined): Live<SubmissionRound[]> {
  return useLive<SubmissionRound[]>(
    sub
      ? (next, fail) =>
          onSnapshot(
            collection(subRef(sub.batchId, sub.taskId, sub.id), 'rounds'),
            (snap) =>
              next(
                snap.docs
                  .flatMap((d) => {
                    const parsed = roundSchema.safeParse(estimate(d));
                    return parsed.success ? [parsed.data] : [];
                  })
                  .sort((a, b) => a.round - b.round),
              ),
            fail,
          )
      : undefined,
    [sub?.batchId, sub?.taskId, sub?.id],
  );
}

// ---- Reviews ----

/**
 * Rates a submission (or a student who handed in nothing). Sending it back keeps the round,
 * opens the next one and sets the student's own due date.
 */
export const review = (t: Task, subId: string, sub: Submission | undefined, rating: Rating, feedback: string, sendBack: { dueAt: number | null } | null) =>
  guarded(async () => {
    const batch = writeBatch(db());
    const round = sub?.round ?? 1;
    const text = feedback.trim().slice(0, MAX_FEEDBACK) || null;
    const visible = t.showRating ? rating : null;
    const ref = subRef(t.batchId, t.id, subId);
    batch.set(ratingsRef(t), { ratings: { [subId]: { rating, round } } }, { merge: true });
    if (sendBack) {
      batch.set(doc(ref, 'rounds', String(round)), {
        round,
        text: sub?.text ?? '',
        files: sub?.files ?? [],
        submittedAt: ts(sub?.submittedAt ?? null),
        rating: visible,
        feedback: text,
        reviewedAt: serverTimestamp(),
      });
    }
    const fields = {
      status: sendBack ? 'reopened' : 'reviewed',
      round: sendBack ? round + 1 : round,
      dueAt: sendBack ? ts(sendBack.dueAt) : ts(sub?.dueAt ?? null),
      feedback: text,
      rating: visible,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (sub) batch.update(ref, fields);
    else batch.set(ref, { ...fields, members: membersOf(t, subId), text: '', files: [], submittedAt: null, submittedBy: null, name: '' });
    await batch.commit();
  });

/** Instructors: all ratings of a task, by submission id. */
export function useRatings(t: Pick<Task, 'batchId' | 'id'>): Live<Ratings> {
  return useLive<Ratings>(
    (next, fail) =>
      onSnapshot(
        ratingsRef(t),
        (snap) => {
          const parsed = ratingsSchema.safeParse(snap.data());
          next(parsed.success ? parsed.data.ratings : {});
        },
        fail,
      ),
    [t.batchId, t.id],
  );
}

/** Instructors: the ratings of several tasks at once (batch and student pages). */
export function useRatingsOf(tasks: readonly Pick<Task, 'batchId' | 'id'>[]): Live<Record<string, Ratings>> {
  const key = tasks.map((t) => `${t.batchId}/${t.id}`).join();
  return useLive<Record<string, Ratings>>(
    (next, fail) => {
      const found: Record<string, Ratings> = {};
      const pending = new Set(tasks.map((t) => t.id));
      if (!pending.size) next({});
      const stops = tasks.map((t) =>
        onSnapshot(
          ratingsRef(t),
          (snap) => {
            const parsed = ratingsSchema.safeParse(snap.data());
            found[t.id] = parsed.success ? parsed.data.ratings : {};
            pending.delete(t.id);
            if (!pending.size) next({ ...found });
          },
          fail,
        ),
      );
      return () => stops.forEach((s) => s());
    },
    [key],
  );
}

/** Instructors: the submissions to several tasks (batch and student pages). */
export function useSubmissionsOf(tasks: readonly Pick<Task, 'batchId' | 'id'>[]): Live<Submission[]> {
  const key = tasks.map((t) => `${t.batchId}/${t.id}`).join();
  return useLive<Submission[]>(
    (next, fail) => {
      const found = new Map<string, Submission[]>();
      if (!tasks.length) next([]);
      const stops = tasks.map((t) =>
        onSnapshot(
          subsOf(t),
          (snap) => {
            found.set(t.id, asList(snap, parseSubmission));
            if (found.size === tasks.length) next([...found.values()].flat());
          },
          fail,
        ),
      );
      return () => stops.forEach((s) => s());
    },
    [key],
  );
}

// ---- Automatic checks (step 36) ----

function parseChecks(data: unknown): TaskChecks | null {
  const parsed = checksSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

/** Instructors: a task's checks, or null without any. */
export function useTaskChecks(t: Pick<Task, 'batchId' | 'id'> | undefined): Live<TaskChecks | null> {
  return useLive<TaskChecks | null>(t ? (next, fail) => onSnapshot(checksRef(t), (snap) => next(parseChecks(snap.data())), fail) : undefined, [t?.batchId, t?.id]);
}

/** Instructors: the check results by submission id. */
export function useCheckResults(t: Pick<Task, 'batchId' | 'id'>): Live<Record<string, SubmissionChecks>> {
  return useLive<Record<string, SubmissionChecks>>(
    (next, fail) =>
      onSnapshot(
        checkResultsRef(t),
        (snap) => {
          const parsed = checkResultsSchema.safeParse(snap.data());
          const results: Record<string, SubmissionChecks> = {};
          if (parsed.success) {
            for (const [id, value] of Object.entries(parsed.data.results)) {
              const one = submissionChecksSchema.safeParse(value);
              if (one.success) results[id] = one.data;
            }
          }
          next(results);
        },
        fail,
      ),
    [t.batchId, t.id],
  );
}

/** Owners: stores a submission's check results. */
export const saveCheckResults = (t: Pick<Task, 'batchId' | 'id'>, subId: string, results: SubmissionChecks) =>
  // mergeFields replaces this submission's entry as a whole (a deep merge would keep an old `problem`).
  guarded(() => setDoc(checkResultsRef(t), { results: { [subId]: JSON.parse(JSON.stringify(results)) as unknown } }, { mergeFields: [new FieldPath('results', subId)] }));

// ---- Peer review ----

export interface PeerAssignment {
  batchId: string;
  taskId: string;
  targets: string[];
}

/** Owners: hands out the peer reviews among the submissions handed in so far. */
export const startPeerReview = (t: Task, subs: readonly Submission[]) =>
  guarded(async () => {
    const handedIn = subs.filter((s) => s.submittedAt !== null);
    const plan = assignPeerReviews(handedIn, t.peerReview, Date.now());
    const batch = writeBatch(db());
    for (const [uid, targets] of Object.entries(plan)) batch.set(peerRef(t, uid), { uid, targets });
    // Submissions handed in before peer review was switched on have no copy yet.
    for (const sub of handedIn) batch.set(peerCopyRef(sub.batchId, sub.taskId, sub.id), peerCopyOf(sub));
    batch.update(taskRef(t.batchId, t.id), { peerStarted: true, updatedAt: serverTimestamp() });
    await batch.commit();
    return Object.keys(plan).length;
  });

const peerCopyOf = (sub: Submission) => ({ text: sub.text, files: sub.files, round: sub.round });

const copied = new Set<string>();

/**
 * Owners: writes the missing reviewer copies of a task whose peer reviews were handed out before
 * the copies existed (once per page load).
 */
export async function ensurePeerCopies(t: Task, subs: readonly Submission[]) {
  if (!t.peerStarted || copied.has(`${t.batchId}/${t.id}`)) return;
  copied.add(`${t.batchId}/${t.id}`);
  const handedIn = subs.filter((s) => s.submittedAt !== null);
  const missing = (await Promise.all(handedIn.map(async (s) => ((await getDoc(peerCopyRef(s.batchId, s.taskId, s.id))).exists() ? [] : [s])))).flat();
  if (!missing.length) return;
  const batch = writeBatch(db());
  missing.slice(0, 450).forEach((s) => batch.set(peerCopyRef(s.batchId, s.taskId, s.id), peerCopyOf(s)));
  await batch.commit();
}

/** Peer reviewers: the anonymous copy of a submission handed to them. */
export function usePeerCopy(batchId: string, taskId: string, subId: string | undefined): Live<{ text: string; files: FileMeta[]; round: number } | null> {
  return useLive(
    subId
      ? (next, fail) =>
          onSnapshot(
            peerCopyRef(batchId, taskId, subId),
            (snap) => {
              const parsed = peerCopySchema.safeParse(snap.data());
              next(parsed.success ? parsed.data : null);
            },
            fail,
          )
      : undefined,
    [batchId, taskId, subId],
  );
}

export function useMyPeerTargets(batchId: string, taskId: string, uid: string | undefined): Live<string[]> {
  return useLive<string[]>(
    uid
      ? (next, fail) =>
          onSnapshot(
            peerRef({ batchId, id: taskId }, uid),
            (snap) => {
              const parsed = peerSchema.safeParse(snap.data());
              next(parsed.success ? parsed.data.targets : []);
            },
            fail,
          )
      : undefined,
    [batchId, taskId, uid],
  );
}

export const savePeerReview = (sub: Pick<Submission, 'batchId' | 'taskId' | 'id'>, comment: string, isNew: boolean) =>
  guarded(async () => {
    const { uid } = me();
    const text = comment.trim().slice(0, MAX_PEER_COMMENT);
    await setDoc(doc(subRef(sub.batchId, sub.taskId, sub.id), 'peerReviews', uid), isNew ? { uid, comment: text, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } : { comment: text, updatedAt: serverTimestamp() }, { merge: !isNew });
  });

/** The peer reviews of a submission (its members, instructors), or only `reviewer`'s own. */
export function usePeerReviews(sub: Pick<Submission, 'batchId' | 'taskId' | 'id'> | undefined, reviewer?: string): Live<PeerReview[]> {
  return useLive<PeerReview[]>(
    sub
      ? (next, fail) => {
          const parse = (d: DocumentSnapshot) => {
            const parsed = peerReviewSchema.safeParse(estimate(d));
            return parsed.success ? { ...parsed.data, reviewer: d.id } : undefined;
          };
          const reviews = collection(subRef(sub.batchId, sub.taskId, sub.id), 'peerReviews');
          return reviewer
            ? onSnapshot(doc(reviews, reviewer), (snap) => next(snap.exists() ? [parse(snap)].flatMap((r) => r ?? []) : []), fail)
            : onSnapshot(reviews, (snap) => next(asList(snap, parse)), fail);
        }
      : undefined,
    [sub?.batchId, sub?.taskId, sub?.id, reviewer],
  );
}

// ---- Instructors (co-owners) ----

/** Instructors list themselves (name only) so others can add them to a task. */
export async function registerInstructor(uid: string, name: string) {
  const ref = doc(db(), 'instructors', uid);
  const current = instructorSchema.safeParse((await getDoc(ref)).data());
  if (current.success && current.data.name === name) return;
  await setDoc(ref, { name: name.slice(0, 60) || 'Instructor', updatedAt: serverTimestamp() });
}

export function useInstructors(): Live<{ uid: string; name: string }[]> {
  return useLive(
    (next, fail) =>
      onSnapshot(
        collection(db(), 'instructors'),
        (snap) =>
          next(
            snap.docs
              .flatMap((d) => {
                const parsed = instructorSchema.safeParse(d.data());
                return parsed.success ? [{ uid: d.id, name: parsed.data.name }] : [];
              })
              .sort((a, b) => a.name.localeCompare(b.name)),
          ),
        fail,
      ),
    [],
  );
}

// ---- Account (export and deletion) ----

/** The student's submissions with their rounds, files and peer reviews, the peer reviews they wrote and the ones handed out to them. */
export async function mySubmissionData(uid: string) {
  const subs = await getDocs(query(collectionGroup(db(), 'submissions'), where('members', 'array-contains', uid)));
  const submissions = await Promise.all(
    subs.docs.map(async (d) => {
      const round = typeof d.data().round === 'number' ? (d.data().round as number) : 1;
      const files = Array.from({ length: round }, (_, i) => doc(d.ref, 'files', `r${i + 1}`));
      return {
        doc: d,
        sole: (d.data().members as unknown[]).length === 1,
        files,
        peerCopy: doc(d.ref, 'forPeers', 'answer'),
        rounds: (await getDocs(collection(d.ref, 'rounds'))).docs,
        peerReviews: (await getDocs(collection(d.ref, 'peerReviews'))).docs,
        /** Each round's zip, base64. */
        zips: async () =>
          Object.fromEntries(
            (await Promise.all(files.map(async (f) => [f.id, bytesSchema.safeParse((await getDoc(f)).data())] as const))).flatMap(([id, parsed]) => (parsed.success ? [[id, parsed.data.data.toBase64()]] : [])),
          ),
      };
    }),
  );
  const written = (await getDocs(query(collectionGroup(db(), 'peerReviews'), where('uid', '==', uid)))).docs;
  const peers = (await getDocs(query(collectionGroup(db(), 'peers'), where('uid', '==', uid)))).docs;
  return { submissions, written, peers };
}

// ---- For the session ----

/** The published and archived tasks of a batch the student is in. */
export function watchBatchTasks(batchId: string, next: (tasks: Task[]) => void) {
  return onSnapshot(
    query(tasksOf(batchId), where('status', 'in', ['published', 'archived'])),
    (snap) => next(asList(snap, parseTask)),
    () => next([]),
  );
}

/** The student's submissions (their own and their groups'), in every batch. */
export function watchMySubmissions(uid: string, next: (subs: Submission[]) => void) {
  return onSnapshot(
    query(collectionGroup(db(), 'submissions'), where('members', 'array-contains', uid)),
    (snap) => next(asList(snap, parseSubmission)),
    () => next([]),
  );
}

/** The peer reviews the student was given. */
export function watchMyPeerAssignments(uid: string, next: (peer: PeerAssignment[]) => void) {
  return onSnapshot(
    query(collectionGroup(db(), 'peers'), where('uid', '==', uid)),
    (snap) =>
      next(
        snap.docs.flatMap((d) => {
          const parsed = peerSchema.safeParse(d.data());
          return parsed.success ? [{ ...pathIds(d), targets: parsed.data.targets }] : [];
        }),
      ),
    () => next([]),
  );
}

/** The peer reviews the student wrote, as "<batchId>/<taskId>/<submissionId>". */
export function watchMyPeerWritten(uid: string, next: (keys: string[]) => void) {
  return onSnapshot(
    query(collectionGroup(db(), 'peerReviews'), where('uid', '==', uid)),
    (snap) =>
      next(
        snap.docs.map((d) => {
          const parts = d.ref.path.split('/');
          return `${parts[1] ?? ''}/${parts[3] ?? ''}/${parts[5] ?? ''}`;
        }),
      ),
    () => next([]),
  );
}

/** Instructors: how many submissions to the tasks they own wait for review (the nav badge). */
export function watchToReview(uid: string, next: (count: number) => void) {
  let owned: Set<string> | undefined;
  let pending: Submission[] | undefined;
  const publish = () => owned && pending && next(pending.filter((s) => owned!.has(`${s.batchId}/${s.taskId}`)).length);
  const stops = [
    onSnapshot(
      query(collectionGroup(db(), 'tasks'), where('owners', 'array-contains', uid)),
      (snap) => {
        owned = new Set(asList(snap, parseTask).filter((t) => t.status !== 'draft').map((t) => `${t.batchId}/${t.id}`));
        publish();
      },
      () => undefined,
    ),
    onSnapshot(
      pendingQuery(),
      (snap) => {
        pending = asList(snap, parseSubmission);
        publish();
      },
      () => undefined,
    ),
  ];
  return () => stops.forEach((s) => s());
}
