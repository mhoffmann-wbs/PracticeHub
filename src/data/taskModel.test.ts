import { describe, expect, it } from 'vitest';
import { accepts, assignPeerReviews, canEdit, dueFor, isLate, isToDo, makeGroups, membersOf, sortForStudent, submissionIdFor, toDoCount, waitingForReview, type Submission, type Task } from './taskModel';

const DAY = 86_400_000;
const NOW = 100 * DAY;

const task = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  batchId: 'b1',
  title: 'Task',
  body: '',
  dueAt: NOW + DAY,
  optional: false,
  answer: 'both',
  accept: [],
  showRating: true,
  resources: [],
  starter: null,
  owners: ['teacher'],
  groups: null,
  peerReview: 0,
  peerStarted: false,
  status: 'published',
  createdBy: 'teacher',
  createdAt: NOW - DAY,
  updatedAt: NOW - DAY,
  ...over,
});

const sub = (over: Partial<Submission> = {}): Submission => ({
  id: 'ada',
  batchId: 'b1',
  taskId: 't1',
  members: ['ada'],
  round: 1,
  status: 'submitted',
  text: 'Hi',
  files: [],
  submittedAt: NOW,
  submittedBy: 'ada',
  name: 'Ada',
  dueAt: null,
  feedback: null,
  rating: null,
  reviewedAt: null,
  updatedAt: NOW,
  ...over,
});

describe('submissions and groups', () => {
  it('keys individual submissions by uid and group ones by group', () => {
    expect(submissionIdFor(task(), 'ada')).toBe('ada');
    const groups = { g1: { name: 'Group 1', members: ['ada', 'bob'] } };
    expect(submissionIdFor(task({ groups }), 'bob')).toBe('g1');
    expect(submissionIdFor(task({ groups }), 'cy')).toBeUndefined();
    expect(membersOf(task({ groups }), 'g1')).toEqual(['ada', 'bob']);
    expect(membersOf(task(), 'ada')).toEqual(['ada']);
  });

  it('makes groups of nearly equal size', () => {
    const groups = makeGroups(['a', 'b', 'c', 'd', 'e'], 2, 7, (n) => `G${n}`);
    expect(Object.keys(groups)).toEqual(['g1', 'g2']);
    expect(Object.values(groups).map((g) => g.members.length).sort()).toEqual([2, 3]);
    expect(Object.values(groups).flatMap((g) => g.members).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(Object.keys(makeGroups(['a'], 3, 1, String))).toEqual(['g1']);
  });
});

describe('due dates and state', () => {
  it('uses the personal due date only while sent back', () => {
    expect(dueFor(task(), sub({ status: 'reopened', dueAt: NOW + 5 * DAY }))).toBe(NOW + 5 * DAY);
    expect(dueFor(task(), sub({ status: 'reviewed', dueAt: NOW + 5 * DAY }))).toBe(NOW + DAY);
  });

  it('marks late submissions and overdue tasks, never optional ones', () => {
    expect(isLate(task(), undefined, NOW)).toBe(false);
    expect(isLate(task(), undefined, NOW + 2 * DAY)).toBe(true);
    expect(isLate(task(), sub({ submittedAt: NOW + 2 * DAY }), NOW + 3 * DAY)).toBe(true);
    expect(isLate(task(), sub(), NOW + 3 * DAY)).toBe(false);
    expect(isLate(task({ optional: true }), undefined, NOW + 2 * DAY)).toBe(false);
    expect(isLate(task({ dueAt: null }), undefined, NOW + 99 * DAY)).toBe(false);
    expect(isLate(task(), sub({ status: 'reopened', dueAt: NOW + 5 * DAY }), NOW + 3 * DAY)).toBe(false);
  });

  it('lets students edit until it is rated', () => {
    expect(canEdit(task(), undefined)).toBe(true);
    expect(canEdit(task(), sub())).toBe(true);
    expect(canEdit(task(), sub({ status: 'reopened' }))).toBe(true);
    expect(canEdit(task(), sub({ status: 'reviewed' }))).toBe(false);
    expect(canEdit(task({ status: 'archived' }), undefined)).toBe(false);
  });

  it('counts required tasks to do and peer reviews', () => {
    const tasks = [task({ id: 'a' }), task({ id: 'b' }), task({ id: 'c', optional: true }), task({ id: 'd' }), task({ id: 'e', groups: { g1: { name: 'G', members: ['bob'] } } })];
    const subs = [sub({ taskId: 'b' }), sub({ taskId: 'd', status: 'reopened' })];
    expect(isToDo(tasks[0]!, undefined)).toBe(true);
    expect(toDoCount(tasks, subs, 'ada')).toBe(2);
    expect(toDoCount(tasks, subs, 'ada', 1)).toBe(3);
  });

  it('sorts open work first', () => {
    const tasks = [task({ id: 'done' }), task({ id: 'later', dueAt: NOW + 9 * DAY }), task({ id: 'soon' }), task({ id: 'back' }), task({ id: 'old', status: 'archived' })];
    const subs = [sub({ taskId: 'done', status: 'reviewed' }), sub({ taskId: 'back', status: 'reopened' })];
    expect(sortForStudent(tasks, subs).map((t) => t.id)).toEqual(['back', 'soon', 'later', 'done', 'old']);
  });

  it('lists submissions waiting for review, oldest first', () => {
    expect(waitingForReview([sub({ id: 'b', submittedAt: 5 }), sub({ id: 'r', status: 'reviewed' }), sub({ id: 'a', submittedAt: 1 })]).map((s) => s.id)).toEqual(['a', 'b']);
  });
});

describe('files', () => {
  it('checks extensions against the task', () => {
    expect(accepts(task(), 'nb.ipynb')).toBe(true);
    expect(accepts(task(), 'photo.JPEG')).toBe(true);
    expect(accepts(task(), 'run.exe')).toBe(false);
    expect(accepts(task(), 'README')).toBe(false);
    expect(accepts(task({ accept: ['.sql'] }), 'q.py')).toBe(false);
  });
});

describe('peer review', () => {
  const subs = ['a', 'b', 'c', 'd'].map((id) => ({ id, members: [id] }));

  it('gives everyone other submissions, each reviewed equally often', () => {
    const plan = assignPeerReviews(subs, 2, 42);
    const counts: Record<string, number> = {};
    for (const [uid, targets] of Object.entries(plan)) {
      expect(targets).toHaveLength(2);
      expect(new Set(targets).size).toBe(2);
      expect(targets).not.toContain(uid);
      for (const t of targets) counts[t] = (counts[t] ?? 0) + 1;
    }
    expect(Object.values(counts)).toEqual([2, 2, 2, 2]);
  });

  it('caps at the other submissions and never hands a group its own', () => {
    const plan = assignPeerReviews([{ id: 'g1', members: ['a', 'b'] }, { id: 'g2', members: ['c'] }], 3, 1);
    expect(plan).toEqual({ a: ['g2'], b: ['g2'], c: ['g1'] });
    expect(assignPeerReviews([{ id: 'g1', members: ['a'] }], 1, 1)).toEqual({});
  });
});
