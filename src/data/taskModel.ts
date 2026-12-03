// Assignments (step 35): tasks an instructor gives a batch (batches/{batchId}/tasks/{taskId}) and
// the students' submissions to them. Called "tasks" in code and Firestore because "assignments"
// already means shared content (assignmentModel.ts). Plain values with times in milliseconds; no
// Firebase here, so the session and the shell can use it.

export const TASK_ANSWERS = ['text', 'files', 'both'] as const;
export type TaskAnswer = (typeof TASK_ANSWERS)[number];

export const TASK_STATUSES = ['draft', 'published', 'archived'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const RATINGS = ['complete', 'partial', 'missing'] as const;
export type Rating = (typeof RATINGS)[number];

export const SUBMISSION_STATUSES = ['submitted', 'reviewed', 'reopened'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/** File types students may upload; a task can narrow the list. */
export const FILE_TYPES = ['.py', '.sql', '.ipynb', '.csv', '.md', '.txt', '.json', '.png', '.jpg'] as const;

/** All files of one submission round, zipped, fit in one Firestore document (the rules check it). */
export const MAX_ZIP_BYTES = 1_000_000;
export const MAX_FILES = 10;
export const MAX_TEXT = 20_000;
export const MAX_BODY = 10_000;
export const MAX_FEEDBACK = 4_000;
export const MAX_PEER_COMMENT = 2_000;
export const MAX_OWNERS = 10;
export const MAX_RESOURCES = 10;

export interface FileMeta {
  name: string;
  /** Uncompressed size in bytes. */
  size: number;
}

/** A group of students who hand in one submission together. */
export interface TaskGroup {
  name: string;
  members: string[];
}

export interface Task {
  id: string;
  batchId: string;
  title: string;
  /** The prompt, Markdown. */
  body: string;
  dueAt: number | null;
  /** Students may hand it in but don't have to: never late, never missing. */
  optional: boolean;
  answer: TaskAnswer;
  /** Accepted file extensions (with the dot); empty: all of FILE_TYPES. */
  accept: string[];
  /** Whether students see the rating (feedback is always shown). */
  showRating: boolean;
  /** Content keys of library items linked from the task. */
  resources: string[];
  /** A file students can download (zipped in tasks/{id}/files/starter). */
  starter: FileMeta | null;
  /** Instructors who review it: they see it in their inbox and may edit and rate it. */
  owners: string[];
  /** Group submissions: groups by id; null for individual submissions (one per student, keyed by uid). */
  groups: Record<string, TaskGroup> | null;
  /** Peer review: how many submissions each student reviews (0: none). */
  peerReview: number;
  /** The owner has handed out the peer reviews. */
  peerStarted: boolean;
  /** When an owner deleted the submitted files (archived tasks, step 37); null while they are kept. */
  filesDeletedAt: number | null;
  status: TaskStatus;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Submission {
  /** The student's uid, or the group's id for group tasks. */
  id: string;
  batchId: string;
  taskId: string;
  /** Who may change it: the student, or the group's members. */
  members: string[];
  /** 1, then one more each time the task is sent back. */
  round: number;
  status: SubmissionStatus;
  text: string;
  files: FileMeta[];
  /** null when an instructor rated a student who handed in nothing. */
  submittedAt: number | null;
  submittedBy: string | null;
  /** The name of whoever submitted last. */
  name: string;
  /** The student's own due date after being sent back (else the task's). */
  dueAt: number | null;
  feedback: string | null;
  /** Only when the task shows ratings; instructors read all ratings from the task's private document. */
  rating: Rating | null;
  reviewedAt: number | null;
  updatedAt: number;
  /** Bytes of the zipped files of earlier rounds and of this round (step 37; missing on older submissions). */
  storedPrev?: number;
  storedNow?: number;
}

/** An earlier round, kept when the task was sent back. */
export interface SubmissionRound {
  round: number;
  text: string;
  files: FileMeta[];
  submittedAt: number | null;
  rating: Rating | null;
  feedback: string | null;
  reviewedAt: number | null;
}

export interface PeerReview {
  /** The reviewer's uid (instructors see who wrote it; students don't). */
  reviewer: string;
  comment: string;
  updatedAt: number;
}

/** Ratings by submission id, for instructors (tasks/{id}/private/ratings). */
export type Ratings = Record<string, { rating: Rating; round: number }>;

/** The id of `uid`'s submission to `task`, or undefined when they are in no group of a group task. */
export function submissionIdFor(task: Pick<Task, 'groups'>, uid: string): string | undefined {
  if (!task.groups) return uid;
  return Object.entries(task.groups).find(([, g]) => g.members.includes(uid))?.[0];
}

/** Who belongs to a submission of `task`. */
export const membersOf = (task: Pick<Task, 'groups'>, submissionId: string): string[] => (task.groups ? (task.groups[submissionId]?.members ?? []) : [submissionId]);

/** The due date that applies to a submission. */
export const dueFor = (task: Pick<Task, 'dueAt'>, sub: Pick<Submission, 'dueAt' | 'status'> | undefined) => (sub?.status === 'reopened' && sub.dueAt !== null ? sub.dueAt : task.dueAt);

export type StudentState = 'todo' | 'submitted' | 'reviewed' | 'reopened';

export const studentState = (sub: Pick<Submission, 'status'> | undefined): StudentState => (sub ? sub.status : 'todo');

/** Whether students can still change their submission (until it is rated). */
export const canEdit = (task: Pick<Task, 'status'>, sub: Pick<Submission, 'status'> | undefined) => task.status === 'published' && (!sub || sub.status !== 'reviewed');

/**
 * The round whose zip holds the submission's current files: while it is sent back and not handed
 * in again, the files shown are still the previous round's.
 */
export const filesRound = (sub: Pick<Submission, 'status' | 'round'>) => (sub.status === 'reopened' ? Math.max(1, sub.round - 1) : sub.round);

/** The stored sizes after handing in a zip of `zipBytes`: a new round adds to the earlier ones, a replacement replaces this round's. */
export function nextStored(current: Pick<Submission, 'status' | 'storedPrev' | 'storedNow'> | undefined, zipBytes: number): { storedPrev: number; storedNow: number } {
  const prev = current?.storedPrev ?? 0;
  return current?.status === 'reopened' ? { storedPrev: prev + (current.storedNow ?? 0), storedNow: zipBytes } : { storedPrev: prev, storedNow: zipBytes };
}

/** Whether a submission's files were deleted with the task's files. */
export const filesDeleted = (task: Pick<Task, 'filesDeletedAt'>, sub: Pick<Submission, 'submittedAt'>) => task.filesDeletedAt !== null && (sub.submittedAt ?? 0) <= task.filesDeletedAt;

/** A Firestore document's own overhead, roughly (names, ids, metadata). */
const DOC_OVERHEAD = 200;

export interface StorageEstimate {
  /** Zipped files of every round (and the starter file). */
  files: number;
  /** Texts, feedback and the documents themselves. */
  other: number;
  total: number;
  /** Some older submissions only know their unzipped sizes, so the estimate is an upper bound. */
  approximate: boolean;
}

/** About how much of Firestore's storage a task and its submissions take. */
export function taskStorage(task: Task, subs: readonly Submission[]): StorageEstimate {
  let files = task.starter?.size ?? 0;
  let other = DOC_OVERHEAD + task.body.length + task.title.length;
  let approximate = false;
  for (const s of subs) {
    other += DOC_OVERHEAD + s.text.length + (s.feedback?.length ?? 0) + s.files.length * 50;
    if (filesDeleted(task, s) || !s.files.length) continue;
    if (s.storedNow !== undefined) files += (s.storedPrev ?? 0) + s.storedNow;
    else {
      approximate = true;
      files += s.files.reduce((sum, f) => sum + f.size, 0);
    }
  }
  return { files, other, total: files + other, approximate };
}

/** Late: handed in after the due date, or not handed in and past it. Optional tasks are never late. */
export function isLate(task: Pick<Task, 'dueAt' | 'optional'>, sub: Pick<Submission, 'dueAt' | 'status' | 'submittedAt'> | undefined, now: number): boolean {
  if (task.optional) return false;
  const due = dueFor(task, sub);
  if (due === null) return false;
  if (!sub || sub.status === 'reopened') return now > due;
  return sub.submittedAt !== null && sub.submittedAt > due;
}

/** A student's open work: published tasks not handed in yet, or sent back. */
export const isToDo = (task: Pick<Task, 'status'>, sub: Pick<Submission, 'status'> | undefined) => task.status === 'published' && (!sub || sub.status === 'reopened');

/** The number on the students' nav entry: required tasks to do and peer reviews to write. */
export function toDoCount(tasks: readonly Task[], subs: readonly Submission[], uid: string, peerToDo = 0): number {
  const byTask = submissionsByTask(subs);
  return tasks.filter((t) => !t.optional && isToDo(t, byTask.get(t.id))).filter((t) => submissionIdFor(t, uid) !== undefined).length + peerToDo;
}

export const submissionsByTask = (subs: readonly Submission[]) => new Map(subs.map((s) => [s.taskId, s]));

/** Open first (soonest due), then waiting for review, then done. */
export function sortForStudent(tasks: readonly Task[], subs: readonly Submission[]): Task[] {
  const byTask = submissionsByTask(subs);
  const order: Record<StudentState, number> = { reopened: 0, todo: 1, submitted: 2, reviewed: 3 };
  return [...tasks].sort((a, b) => {
    const sa = byTask.get(a.id);
    const sb = byTask.get(b.id);
    const archived = Number(a.status === 'archived') - Number(b.status === 'archived');
    return archived || order[studentState(sa)] - order[studentState(sb)] || (dueFor(a, sa) ?? Infinity) - (dueFor(b, sb) ?? Infinity) || b.createdAt - a.createdAt;
  });
}

/** Submissions waiting for review, oldest first. */
export const waitingForReview = (subs: readonly Submission[]) => subs.filter((s) => s.status === 'submitted').sort((a, b) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0));

export function canonicalExtension(name: string): string {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  return ext === '.jpeg' ? '.jpg' : ext;
}

/** Whether `task` accepts a file named `name`. */
export function accepts(task: Pick<Task, 'accept'>, name: string): boolean {
  const ext = canonicalExtension(name);
  const allowed: readonly string[] = task.accept.length ? task.accept : FILE_TYPES;
  return name.includes('.') && allowed.includes(ext);
}

/**
 * Hands out peer reviews: each member of a submission reviews `count` other submissions (never
 * their own), spread evenly. `seed` shuffles the order so neighbours differ between tasks.
 * Returns the submission ids each reviewer gets.
 */
export function assignPeerReviews(subs: readonly Pick<Submission, 'id' | 'members'>[], count: number, seed: number): Record<string, string[]> {
  const n = subs.length;
  const result: Record<string, string[]> = {};
  if (n < 2 || count < 1) return result;
  const order = shuffled(subs, seed);
  const k = Math.min(count, n - 1);
  order.forEach((sub, i) => {
    sub.members.forEach((uid, m) => {
      const targets: string[] = [];
      // Members of one group start at different offsets, so a group sees more of the class.
      for (let step = 1 + ((m * k) % (n - 1)); targets.length < k; step++) {
        const target = order[(i + (((step - 1) % (n - 1)) + 1)) % n]!.id;
        if (!targets.includes(target)) targets.push(target);
      }
      result[uid] = targets;
    });
  });
  return result;
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Splits students into `count` groups of nearly equal size, shuffled by `seed`. */
export function makeGroups(uids: readonly string[], count: number, seed: number, name: (n: number) => string): Record<string, TaskGroup> {
  const groups: Record<string, TaskGroup> = {};
  const size = Math.max(1, Math.min(count, uids.length));
  for (let g = 0; g < size; g++) groups[`g${g + 1}`] = { name: name(g + 1), members: [] };
  shuffled(uids, seed).forEach((uid, i) => groups[`g${(i % size) + 1}`]!.members.push(uid));
  return groups;
}
