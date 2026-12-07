// Assignments (batches/{batchId}/assignments/{id}) as the app uses them: plain values with times
// in milliseconds, and the rules for when timed quizzes open, close and release their results.
// No Firebase here, so the session and the shell can use it.

export type ReleaseResults = 'immediately' | 'afterClose' | 'manual';

interface AssignmentBase {
  id: string;
  batchId: string;
  /** "<type>:<id>" of the shared item. */
  contentKey: string;
  /** Optional due date (share only). */
  dueAt: number | null;
  createdBy: string;
}

export interface ShareAssignment extends AssignmentBase {
  kind: 'share';
}

export interface TimedAssignment extends AssignmentBase {
  kind: 'timed';
  opensAt: number;
  closesAt: number;
  /** Minutes from the student's start, capped at the close; null = until the close. */
  durationMin: number | null;
  releaseResults: ReleaseResults;
  /** Set by the instructor; releases the results of `manual` assignments. */
  released: boolean;
  singleAttempt: boolean;
}

export type Assignment = ShareAssignment | TimedAssignment;

/**
 * The rules accept timed submissions this long after the close (or the end of the duration), so
 * the automatic submission at time-out still gets through on a slow connection.
 */
export const TIMED_GRACE_MS = 120_000;

export type TimedStatus = 'upcoming' | 'open' | 'closed';

export function timedStatus(a: TimedAssignment, now: number): TimedStatus {
  if (now < a.opensAt) return 'upcoming';
  return now < a.closesAt ? 'open' : 'closed';
}

/** When an attempt started at `startedAt` runs out of time. */
export function deadlineOf(a: TimedAssignment, startedAt: number): number {
  return a.durationMin === null ? a.closesAt : Math.min(a.closesAt, startedAt + a.durationMin * 60_000);
}

/** Whether students may see their scores and review. */
export function resultsReleased(a: TimedAssignment, now: number): boolean {
  if (a.releaseResults === 'immediately') return true;
  if (a.releaseResults === 'afterClose') return now >= a.closesAt;
  return a.released;
}

/** The date students should finish by: the due date, or a timed quiz's close. */
export const dueOf = (a: Assignment): number | null => (a.kind === 'timed' ? a.closesAt : a.dueAt);

/**
 * The assignment that matters most for one item (a student may get it from several batches):
 * an open timed quiz, then an upcoming one, then the latest closed one, then a share with the
 * earliest due date. Several keys: the item's language versions (step 38).
 */
export function primaryAssignment(assignments: readonly Assignment[], contentKey: string | readonly string[], now: number): Assignment | undefined {
  const keys = typeof contentKey === 'string' ? [contentKey] : contentKey;
  const mine = assignments.filter((a) => keys.includes(a.contentKey));
  const timed = mine.filter((a): a is TimedAssignment => a.kind === 'timed');
  const by = (status: TimedStatus) => timed.filter((a) => timedStatus(a, now) === status);
  const open = by('open').sort((a, b) => a.closesAt - b.closesAt)[0];
  const upcoming = by('upcoming').sort((a, b) => a.opensAt - b.opensAt)[0];
  const closed = by('closed').sort((a, b) => b.closesAt - a.closesAt)[0];
  const share = mine
    .filter((a) => a.kind === 'share')
    .sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity))[0];
  return open ?? upcoming ?? closed ?? share;
}
