import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

// Guests (step 17): anonymous users in one batch, under an alias.
let env: RulesTestEnvironment;

const as = (uid: string, github?: string) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.org`,
      firebase: { sign_in_provider: 'password', identities: { email: [`${uid}@example.org`], ...(github ? { 'github.com': [github] } : {}) } },
    })
    .firestore();
const guest = (uid: string) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous', identities: {} } }).firestore();
const teacher = () => as('teacher', '1001');

const inDays = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000);
const minutes = (n: number) => Timestamp.fromMillis(Date.now() + n * 60_000);

async function admin(fn: (db: Firestore) => Promise<unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await fn(ctx.firestore() as unknown as Firestore);
  });
}

const batchDoc = { name: 'DS', course: 'data-science', instructorEmails: [], archived: false, createdAt: Timestamp.now(), createdBy: 'teacher' };

/** Joins batch `batchId` as guest `uid` with `alias`: guest document and alias index in one batch. */
function join(uid: string, alias: string, batchId = 'ds', code = 'abcde12345', aliasKey = alias.toLowerCase()) {
  const db = guest(uid);
  const batch = writeBatch(db);
  batch.set(doc(db, `batches/${batchId}/guests/${uid}`), { alias, code, joinedAt: serverTimestamp() });
  batch.set(doc(db, `batches/${batchId}/aliases/${aliasKey}`), { uid });
  return batch.commit();
}

const seedGuest = (uid: string, alias: string) =>
  admin(async (db) => {
    await setDoc(doc(db, `batches/ds/guests/${uid}`), { alias, code: 'abcde12345', joinedAt: Timestamp.now() });
    await setDoc(doc(db, `batches/ds/aliases/${alias.toLowerCase()}`), { uid });
  });

const timedAttempt = (uid: string, over: Record<string, unknown> = {}) => ({
  uid,
  contentKey: 'quiz:hidden-quiz',
  title: 'Hidden quiz',
  mode: 'timed',
  batchId: 'ds',
  assignmentId: 'open',
  startedAt: minutes(-5),
  submittedAt: serverTimestamp(),
  answers: { 'q-1': 'o-abc' },
  results: { 'q-1': { correct: true, points: 1 } },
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
beforeEach(async () => {
  await env.clearFirestore();
  await admin(async (db) => {
    await setDoc(doc(db, 'batches/ds'), { ...batchDoc, allowGuests: true });
    await setDoc(doc(db, 'batches/closed'), batchDoc);
    await setDoc(doc(db, 'batches/old'), { ...batchDoc, archived: true, allowGuests: true });
    await setDoc(doc(db, 'joinCodes/abcde12345'), { batchId: 'ds', expiresAt: inDays(30), createdBy: 'teacher', createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes/expired999'), { batchId: 'ds', expiresAt: inDays(-1), createdBy: 'teacher', createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes/closed1234'), { batchId: 'closed', expiresAt: inDays(30), createdBy: 'teacher', createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes/oldbatch12'), { batchId: 'old', expiresAt: inDays(30), createdBy: 'teacher', createdAt: Timestamp.now() });
    await setDoc(doc(db, 'batches/ds/assignments/shared'), { contentKey: 'quiz:hidden-quiz', kind: 'share', dueAt: null, createdBy: 'teacher', createdAt: Timestamp.now() });
    await setDoc(doc(db, 'batches/ds/assignments/open'), {
      contentKey: 'quiz:hidden-quiz',
      kind: 'timed',
      dueAt: null,
      createdBy: 'teacher',
      createdAt: Timestamp.now(),
      opensAt: minutes(-60),
      closesAt: minutes(60),
      durationMin: null,
      releaseResults: 'afterClose',
      released: false,
      singleAttempt: false,
    });
  });
});

describe('joining as a guest', () => {
  it('works with a valid code when the batch allows guests', async () => {
    await assertSucceeds(join('g1', 'Pixel'));
    await assertSucceeds(getDoc(doc(guest('g1'), 'batches/ds/guests/g1')));
  });

  it('fails when guests are not allowed, the batch is archived, or the code is wrong or expired', async () => {
    await assertFails(join('g1', 'Pixel', 'closed', 'closed1234'));
    await assertFails(join('g1', 'Pixel', 'old', 'oldbatch12'));
    await assertFails(join('g1', 'Pixel', 'ds', 'expired999'));
    await assertFails(join('g1', 'Pixel', 'ds', 'closed1234'));
  });

  it('needs a unique alias, indexed in lower case, without slashes or padding', async () => {
    await assertSucceeds(join('g1', 'Pixel'));
    await assertFails(join('g2', 'PIXEL'));
    await assertFails(join('g2', 'Other', 'ds', 'abcde12345', 'someone'));
    await assertFails(join('g2', ' Padded'));
    await assertFails(join('g2', 'a'.repeat(31)));
    const db = guest('g3');
    await assertFails(setDoc(doc(db, 'batches/ds/guests/g3'), { alias: 'Alone', code: 'abcde12345', joinedAt: serverTimestamp() }));
  });

  it('only anonymous users join as guests, only themselves, and can leave', async () => {
    const db = as('ada');
    const batch = writeBatch(db);
    batch.set(doc(db, 'batches/ds/guests/ada'), { alias: 'Ada', code: 'abcde12345', joinedAt: serverTimestamp() });
    batch.set(doc(db, 'batches/ds/aliases/ada'), { uid: 'ada' });
    await assertFails(batch.commit());
    const g = guest('g1');
    const other = writeBatch(g);
    other.set(doc(g, 'batches/ds/guests/g2'), { alias: 'Pixel', code: 'abcde12345', joinedAt: serverTimestamp() });
    other.set(doc(g, 'batches/ds/aliases/pixel'), { uid: 'g2' });
    await assertFails(other.commit());
    await join('g1', 'Pixel');
    await assertSucceeds(deleteDoc(doc(g, 'batches/ds/aliases/pixel')));
    await assertSucceeds(deleteDoc(doc(g, 'batches/ds/guests/g1')));
  });

  it('guests cannot become members or join a second way', async () => {
    const db = guest('g1');
    await assertFails(setDoc(doc(db, 'batches/ds/members/g1'), { uid: 'g1', displayName: 'Pixel', code: 'abcde12345', joinedAt: serverTimestamp() }));
    await join('g1', 'Pixel');
    await assertFails(updateDoc(doc(db, 'batches/ds/guests/g1'), { alias: 'Other' }));
  });

  it('a guest who creates an account becomes a member with their guest code, even once it has expired', async () => {
    await admin(async (db) => {
      await setDoc(doc(db, 'batches/ds/guests/g1'), { alias: 'Pixel', code: 'expired999', joinedAt: Timestamp.now() });
      await setDoc(doc(db, 'batches/ds/aliases/pixel'), { uid: 'g1' });
    });
    // Still anonymous: not yet.
    await assertFails(setDoc(doc(guest('g1'), 'batches/ds/members/g1'), { uid: 'g1', displayName: 'Pixel', code: 'expired999', joinedAt: serverTimestamp() }));
    // Linked to an email account (same uid): the guest document lets them in and goes in the same batch.
    const db = as('g1');
    const batch = writeBatch(db);
    batch.set(doc(db, 'batches/ds/members/g1'), { uid: 'g1', displayName: 'Pixel', code: 'expired999', joinedAt: serverTimestamp() });
    batch.set(doc(db, 'users/g1/batches/ds'), { joinedAt: serverTimestamp() });
    batch.delete(doc(db, 'batches/ds/guests/g1'));
    batch.delete(doc(db, 'batches/ds/aliases/pixel'));
    await assertSucceeds(batch.commit());
    // Others can't use an expired code that way.
    await assertFails(setDoc(doc(as('bob'), 'batches/ds/members/bob'), { uid: 'bob', displayName: 'Bob', code: 'expired999', joinedAt: serverTimestamp() }));
    await admin((a) => updateDoc(doc(a, 'batches/ds'), { archived: true }));
    await admin((a) => setDoc(doc(a, 'batches/ds/guests/g2'), { alias: 'Two', code: 'abcde12345', joinedAt: Timestamp.now() }));
    await assertFails(setDoc(doc(as('g2'), 'batches/ds/members/g2'), { uid: 'g2', displayName: 'Two', code: 'abcde12345', joinedAt: serverTimestamp() }));
  });

  it('instructors list and remove guests; guests and students cannot list them', async () => {
    await seedGuest('g1', 'Pixel');
    await assertSucceeds(getDocs(collection(teacher(), 'batches/ds/guests')));
    await assertFails(getDocs(collection(guest('g1'), 'batches/ds/guests')));
    await assertFails(getDocs(collection(as('ada'), 'batches/ds/guests')));
    await assertSucceeds(deleteDoc(doc(teacher(), 'batches/ds/aliases/pixel')));
    await assertSucceeds(deleteDoc(doc(teacher(), 'batches/ds/guests/g1')));
  });

  it('instructors switch guests on and off', async () => {
    await assertSucceeds(updateDoc(doc(teacher(), 'batches/closed'), { allowGuests: true }));
    await assertFails(updateDoc(doc(teacher(), 'batches/closed'), { allowGuests: 'yes' }));
  });
});

describe('what guests read', () => {
  it('their batch, its assignments, published results and live pointer, until it is archived', async () => {
    await seedGuest('g1', 'Pixel');
    await admin((db) => setDoc(doc(db, 'batches/ds/live/current'), { sessionId: 's1', contentKey: 'quiz:hidden-quiz', title: 'Live', createdAt: Timestamp.now() }));
    const db = guest('g1');
    await assertSucceeds(getDoc(doc(db, 'batches/ds')));
    await assertSucceeds(getDocs(collection(db, 'batches/ds/assignments')));
    await assertSucceeds(getDoc(doc(db, 'batches/ds/live/current')));
    await assertFails(getDoc(doc(db, 'batches/closed')));
    await assertFails(getDocs(collection(guest('g2'), 'batches/ds/assignments')));
    await admin((a) => updateDoc(doc(a, 'batches/ds'), { archived: true }));
    await assertFails(getDocs(collection(db, 'batches/ds/assignments')));
  });

  it('a join code they know', async () => {
    await assertSucceeds(getDoc(doc(guest('g1'), 'joinCodes/abcde12345')));
  });
});

describe('what guests write', () => {
  it('no profile, progress, summary, report or self-paced attempt', async () => {
    const db = guest('g1');
    await assertFails(setDoc(doc(db, 'users/g1'), { displayName: 'Pixel', email: null, locale: 'en', hideFromLeaderboards: false, createdAt: serverTimestamp() }));
    await assertFails(
      setDoc(doc(db, 'progress/g1/items/quiz:a'), {
        contentKey: 'quiz:a',
        type: 'quiz',
        openedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
        completedAt: null,
        percent: 0,
        timeSpentSec: 0,
        details: {},
      }),
    );
    await assertFails(setDoc(doc(db, 'summaries/g1'), { items: {}, lastActiveAt: serverTimestamp(), totalTimeSec: 0 }));
    const { batchId: _b, assignmentId: _a, ...selfPaced } = timedAttempt('g1', { mode: 'self' });
    await assertFails(addDoc(collection(db, 'attempts'), selfPaced));
  });

  it('timed attempts in their batch; instructors delete them as guest data', async () => {
    await assertFails(setDoc(doc(guest('g1'), 'attempts/t1'), timedAttempt('g1')));
    await seedGuest('g1', 'Pixel');
    await assertSucceeds(setDoc(doc(guest('g1'), 'attempts/t1'), timedAttempt('g1')));
    // While still a guest of the batch, the attempt stays.
    await assertFails(deleteDoc(doc(guest('g1'), 'attempts/t1')));
    await assertSucceeds(getDoc(doc(teacher(), 'attempts/t1')));
    await assertSucceeds(deleteDoc(doc(teacher(), 'attempts/t1')));
  });

  it('instructors cannot delete students’ timed attempts', async () => {
    await admin(async (db) => {
      await setDoc(doc(db, 'batches/ds/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'abcde12345', joinedAt: Timestamp.now() });
      await setDoc(doc(db, 'attempts/a1'), { ...timedAttempt('ada'), submittedAt: Timestamp.now() });
    });
    await assertFails(deleteDoc(doc(teacher(), 'attempts/a1')));
  });

  it('live quizzes under their alias, marked as guest', async () => {
    await seedGuest('g1', 'Pixel');
    await admin((db) =>
      setDoc(doc(db, 'liveSessions/s1'), {
        contentKey: 'quiz:hidden-quiz',
        title: 'Live',
        batchIds: ['ds'],
        hostUid: 'teacher',
        createdAt: Timestamp.now(),
        settings: { resultsMode: 'each', leaderboard: true, speedPoints: true, timePerQuestion: 30, qna: true, reactions: true },
        questionIds: ['q-1'],
        phase: 'open',
        questionIndex: 0,
        questionId: 'q-1',
        questionOpenedAt: Timestamp.now(),
        questionTimeSec: 30,
        endedAt: null,
      }),
    );
    const db = guest('g1');
    const participant = { uid: 'g1', displayName: 'Pixel', anonymous: false, batchId: 'ds', joinedAt: serverTimestamp() };
    await assertFails(setDoc(doc(db, 'liveSessions/s1/participants/g1'), participant));
    await assertFails(setDoc(doc(db, 'liveSessions/s1/participants/g1'), { ...participant, guest: true, displayName: 'Ada' }));
    await assertSucceeds(setDoc(doc(db, 'liveSessions/s1/participants/g1'), { ...participant, guest: true }));
    await assertSucceeds(setDoc(doc(db, 'liveSessions/s1/responses/q-1_g1'), { uid: 'g1', questionId: 'q-1', answer: 'o-a', answeredAt: serverTimestamp() }));
    // Students can't pass as guests.
    await admin((a) => setDoc(doc(a, 'batches/ds/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'abcde12345', joinedAt: Timestamp.now() }));
    await assertFails(setDoc(doc(as('ada'), 'liveSessions/s1/participants/ada'), { ...participant, uid: 'ada', displayName: 'Ada', guest: true }));
    await assertSucceeds(setDoc(doc(as('ada'), 'liveSessions/s1/participants/ada'), { ...participant, uid: 'ada', displayName: 'Ada' }));
  });
});
