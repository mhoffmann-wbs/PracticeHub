import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const as = (uid: string, github?: string) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.org`,
      firebase: { sign_in_provider: 'password', identities: { email: [`${uid}@example.org`], ...(github ? { 'github.com': [github] } : {}) } },
    })
    .firestore();

const teacher = () => as('teacher', '1001');
const minutes = (n: number) => Timestamp.fromMillis(Date.now() + n * 60_000);

const share = (over: Record<string, unknown> = {}) => ({
  contentKey: 'quiz:hidden-quiz',
  kind: 'share',
  dueAt: null,
  createdBy: 'teacher',
  createdAt: serverTimestamp(),
  ...over,
});

const timed = (over: Record<string, unknown> = {}) => ({
  ...share({ kind: 'timed' }),
  opensAt: minutes(-60),
  closesAt: minutes(60),
  durationMin: null,
  releaseResults: 'afterClose',
  released: false,
  singleAttempt: false,
  ...over,
});

const attempt = (uid: string, assignmentId: string, over: Record<string, unknown> = {}) => ({
  uid,
  contentKey: 'quiz:hidden-quiz',
  title: 'Hidden quiz',
  mode: 'timed',
  batchId: 'ds',
  assignmentId,
  startedAt: minutes(-5),
  submittedAt: serverTimestamp(),
  answers: { 'q-1': 'o-abc' },
  results: { 'q-1': { correct: true, points: 1, maxPoints: 1, answered: true, scorable: true } },
  points: 1,
  maxPoints: 1,
  percent: 100,
  answered: 1,
  answerable: 1,
  ...over,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());

// Times are relative to now: the emulator's request.time is the real clock, so "after the
// window" means an assignment that closed in the past.
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const batch = { name: 'DS', course: 'data-science', instructorEmails: [], archived: false, createdAt: Timestamp.now(), createdBy: 'teacher' };
    await setDoc(doc(db, 'batches/ds'), batch);
    await setDoc(doc(db, 'batches/da'), { ...batch, name: 'DA' });
    await setDoc(doc(db, 'batches/ds/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'abcde12345', joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'users/ada/batches/ds'), { joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'batches/da/members/bob'), { uid: 'bob', displayName: 'Bob', code: 'abcde12345', joinedAt: Timestamp.now() });
    const created = { createdAt: Timestamp.now() };
    await setDoc(doc(db, 'batches/ds/assignments/share1'), { ...share(), ...created });
    await setDoc(doc(db, 'batches/ds/assignments/open'), { ...timed(), ...created });
    await setDoc(doc(db, 'batches/ds/assignments/once'), { ...timed({ singleAttempt: true }), ...created });
    await setDoc(doc(db, 'batches/ds/assignments/later'), { ...timed({ opensAt: minutes(60), closesAt: minutes(120) }), ...created });
    await setDoc(doc(db, 'batches/ds/assignments/closed'), { ...timed({ opensAt: minutes(-120), closesAt: minutes(-10) }), ...created });
    await setDoc(doc(db, 'batches/ds/assignments/short'), { ...timed({ durationMin: 2 }), ...created });
  });
});

describe('assignments', () => {
  it('instructors create, change and delete them; students cannot', async () => {
    await assertSucceeds(setDoc(doc(teacher(), 'batches/ds/assignments/a1'), share({ dueAt: minutes(60 * 24) })));
    await assertSucceeds(setDoc(doc(teacher(), 'batches/ds/assignments/a2'), timed()));
    await assertSucceeds(updateDoc(doc(teacher(), 'batches/ds/assignments/a2'), { released: true, closesAt: minutes(90) }));
    await assertFails(updateDoc(doc(teacher(), 'batches/ds/assignments/a2'), { contentKey: 'quiz:other' }));
    await assertSucceeds(deleteDoc(doc(teacher(), 'batches/ds/assignments/a1')));
    await assertFails(setDoc(doc(as('ada'), 'batches/ds/assignments/a3'), share({ createdBy: 'ada' })));
    await assertFails(deleteDoc(doc(as('ada'), 'batches/ds/assignments/share1')));
  });

  it('rejects malformed assignments', async () => {
    const db = teacher();
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x1'), share({ createdBy: 'someone' })));
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x2'), share({ opensAt: minutes(0) })));
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x3'), timed({ contentKey: 'material:links' })));
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x4'), timed({ opensAt: minutes(60), closesAt: minutes(0) })));
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x5'), timed({ durationMin: 0 })));
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x6'), timed({ releaseResults: 'never' })));
    const { singleAttempt: _, ...incomplete } = timed();
    await assertFails(setDoc(doc(db, 'batches/ds/assignments/x7'), incomplete));
  });

  it('members read their batch’s assignments; others do not', async () => {
    await assertSucceeds(getDocs(collection(as('ada'), 'batches/ds/assignments')));
    await assertFails(getDocs(collection(as('bob'), 'batches/ds/assignments')));
    await assertFails(getDoc(doc(as('bob'), 'batches/ds/assignments/share1')));
    await assertSucceeds(getDocs(collectionGroup(teacher(), 'assignments')));
    await assertFails(getDocs(collectionGroup(as('ada'), 'assignments')));
  });

  it('published results: instructors write, members read', async () => {
    const results = { students: 3, questions: { 'q-1': { answered: 3, correct: 2 } }, updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(teacher(), 'batches/ds/assignments/closed/results/summary'), results));
    await assertFails(setDoc(doc(teacher(), 'batches/ds/assignments/closed/results/other'), results));
    await assertFails(setDoc(doc(as('ada'), 'batches/ds/assignments/closed/results/summary'), results));
    await assertSucceeds(getDoc(doc(as('ada'), 'batches/ds/assignments/closed/results/summary')));
    await assertFails(getDoc(doc(as('bob'), 'batches/ds/assignments/closed/results/summary')));
  });
});

describe('timed attempts', () => {
  it('members submit inside the window', async () => {
    await assertSucceeds(setDoc(doc(as('ada'), 'attempts/t1'), attempt('ada', 'open')));
    await assertSucceeds(setDoc(doc(as('ada'), 'attempts/t2'), attempt('ada', 'open')));
  });

  it('not before it opens, after it closes, or for another batch', async () => {
    await assertFails(setDoc(doc(as('ada'), 'attempts/t1'), attempt('ada', 'later', { startedAt: minutes(-1) })));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t2'), attempt('ada', 'closed', { startedAt: minutes(-60) })));
    await assertFails(setDoc(doc(as('bob'), 'attempts/t3'), attempt('bob', 'open')));
    await assertFails(setDoc(doc(as('bob'), 'attempts/t4'), attempt('bob', 'open', { batchId: 'da' })));
  });

  it('must match a timed assignment of the same quiz, started inside the window', async () => {
    await assertFails(setDoc(doc(as('ada'), 'attempts/t1'), attempt('ada', 'share1')));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t2'), attempt('ada', 'missing')));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t3'), attempt('ada', 'open', { contentKey: 'quiz:other' })));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t4'), attempt('ada', 'open', { startedAt: minutes(-90) })));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t5'), attempt('ada', 'open', { mode: 'self' })));
  });

  it('respects the duration, with a short grace', async () => {
    await assertSucceeds(setDoc(doc(as('ada'), 'attempts/t1'), attempt('ada', 'short', { startedAt: minutes(-3) })));
    await assertFails(setDoc(doc(as('ada'), 'attempts/t2'), attempt('ada', 'short', { startedAt: minutes(-5) })));
  });

  it('one attempt only: a fixed id, written once', async () => {
    await assertFails(setDoc(doc(as('ada'), 'attempts/random'), attempt('ada', 'once')));
    await assertSucceeds(setDoc(doc(as('ada'), 'attempts/once_ada'), attempt('ada', 'once')));
    await assertFails(setDoc(doc(as('ada'), 'attempts/once_ada'), attempt('ada', 'once', { points: 0 })));
  });

  it('are deleted only together with the account', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users/ada'), { displayName: 'Ada' }));
    await setDoc(doc(as('ada'), 'attempts/once_ada'), attempt('ada', 'once'));
    await assertFails(deleteDoc(doc(as('ada'), 'attempts/once_ada')));
    const db = as('ada');
    // Leaving the batch isn't enough: joining again would allow a second attempt.
    const leave = writeBatch(db);
    leave.delete(doc(db, 'batches/ds/members/ada'));
    leave.delete(doc(db, 'users/ada/batches/ds'));
    leave.delete(doc(db, 'attempts/once_ada'));
    await assertFails(leave.commit());
    const remove = writeBatch(db);
    remove.delete(doc(db, 'batches/ds/members/ada'));
    remove.delete(doc(db, 'users/ada/batches/ds'));
    remove.delete(doc(db, 'attempts/once_ada'));
    remove.delete(doc(db, 'users/ada'));
    await assertSucceeds(remove.commit());
  });

  it('go once their assignment is deleted (an item deleted from the library): by the student or an instructor', async () => {
    await setDoc(doc(as('ada'), 'attempts/once_ada'), attempt('ada', 'once'));
    await setDoc(doc(as('ada'), 'attempts/t2'), attempt('ada', 'open'));
    await assertFails(deleteDoc(doc(teacher(), 'attempts/t2')));
    await assertFails(deleteDoc(doc(as('ada'), 'attempts/t2')));
    await deleteDoc(doc(teacher(), 'batches/ds/assignments/once'));
    await deleteDoc(doc(teacher(), 'batches/ds/assignments/open'));
    await assertFails(deleteDoc(doc(as('bob'), 'attempts/once_ada')));
    await assertSucceeds(deleteDoc(doc(as('ada'), 'attempts/once_ada')));
    await assertSucceeds(deleteDoc(doc(teacher(), 'attempts/t2')));
  });
});

describe('live attempts after a deleted item', () => {
  it('instructors delete them once the session is gone', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'liveSessions/s1'), { hostUid: 'teacher', contentKey: 'quiz:hidden-quiz' });
      const { batchId: _b, assignmentId: _a, ...rest } = attempt('ada', '');
      await setDoc(doc(db, 'attempts/live_s1_ada'), { ...rest, mode: 'live', sessionId: 's1', livePoints: 10, rank: 1, submittedAt: Timestamp.now() });
    });
    await assertFails(deleteDoc(doc(teacher(), 'attempts/live_s1_ada')));
    await env.withSecurityRulesDisabled((ctx) => deleteDoc(doc(ctx.firestore(), 'liveSessions/s1')));
    await assertFails(deleteDoc(doc(as('bob'), 'attempts/live_s1_ada')));
    await assertSucceeds(deleteDoc(doc(teacher(), 'attempts/live_s1_ada')));
  });
});
