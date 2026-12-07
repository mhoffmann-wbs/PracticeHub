import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, deleteField, doc, FieldPath, getDoc, getDocs, increment, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const STUDENT = { uid: 'ada', email: 'ada@example.org' };
const OTHER = { uid: 'bob', email: 'bob@example.org' };

const as = (user: { uid: string; email: string }, github?: string) =>
  env
    .authenticatedContext(user.uid, {
      email: user.email,
      firebase: { sign_in_provider: 'password', identities: { email: [user.email], ...(github ? { 'github.com': [github] } : {}) } },
    })
    .firestore();
const instructor = () => as({ uid: 'teacher', email: 'teacher@example.org' }, '1001');

const KEY = 'material:links';
const item = (over: Record<string, unknown> = {}) => ({
  contentKey: KEY,
  type: 'material',
  openedAt: serverTimestamp(),
  lastActiveAt: serverTimestamp(),
  completedAt: null,
  percent: 0,
  timeSpentSec: 0,
  details: {},
  ...over,
});
const summary = (over: Record<string, unknown> = {}) => ({ items: {}, lastActiveAt: serverTimestamp(), totalTimeSec: 0, ...over });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('progress items', () => {
  it('a student records, updates and completes their own progress', async () => {
    const ref = doc(as(STUDENT), `progress/ada/items/${KEY}`);
    await assertSucceeds(setDoc(ref, item({ timeSpentSec: 12 })));
    await assertSucceeds(updateDoc(ref, { percent: 60, timeSpentSec: increment(30), lastActiveAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref, { percent: 100, completedAt: serverTimestamp(), lastActiveAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref, { percent: 100, lastActiveAt: serverTimestamp(), details: { scrolled: true } }));
    await assertSucceeds(deleteDoc(ref));
  });

  it('rejects other students, faked dates, shrinking or inflated time, bad values and extra fields', async () => {
    const ref = doc(as(STUDENT), `progress/ada/items/${KEY}`);
    await assertFails(setDoc(doc(as(OTHER), `progress/ada/items/${KEY}`), item()));
    await assertFails(setDoc(ref, item({ openedAt: Timestamp.fromMillis(0) })));
    await assertFails(setDoc(ref, item({ contentKey: 'material:other' })));
    await assertFails(setDoc(ref, item({ percent: 120 })));
    await assertFails(setDoc(ref, item({ timeSpentSec: 99_999 })));
    await assertFails(setDoc(ref, item({ grade: 'A' })));
    await assertSucceeds(setDoc(ref, item({ timeSpentSec: 100 })));
    await assertFails(updateDoc(ref, { timeSpentSec: 50, lastActiveAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { timeSpentSec: increment(7200), lastActiveAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { openedAt: serverTimestamp(), lastActiveAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { completedAt: Timestamp.fromMillis(0), lastActiveAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { percent: 50 }));
  });

  it('only the student and instructors can read it', async () => {
    await setDoc(doc(as(STUDENT), `progress/ada/items/${KEY}`), item());
    await assertSucceeds(getDoc(doc(as(STUDENT), `progress/ada/items/${KEY}`)));
    await assertSucceeds(getDoc(doc(instructor(), `progress/ada/items/${KEY}`)));
    await assertFails(getDoc(doc(as(OTHER), `progress/ada/items/${KEY}`)));
  });
});

describe('summaries', () => {
  it('a student keeps their own summary; total time only grows', async () => {
    const ref = doc(as(STUDENT), 'summaries/ada');
    await assertSucceeds(setDoc(ref, summary({ items: { [KEY]: { percent: 10, completed: false } }, totalTimeSec: 30 })));
    await assertSucceeds(setDoc(ref, { items: { [KEY]: { percent: 100, completed: true } }, lastActiveAt: serverTimestamp(), totalTimeSec: increment(30) }, { merge: true }));
    await assertFails(updateDoc(ref, { totalTimeSec: 0, lastActiveAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { badge: 'gold', lastActiveAt: serverTimestamp() }));
    await assertFails(setDoc(doc(as(OTHER), 'summaries/ada'), summary()));
  });

  it('a student forgets a deleted item: its progress document and summary line together, nothing else changes', async () => {
    const db = as(STUDENT);
    await setDoc(doc(db, `progress/ada/items/${KEY}`), item());
    await setDoc(doc(db, 'summaries/ada'), summary({ items: { [KEY]: { percent: 10, completed: false }, 'quiz:x': { percent: 5, completed: false } }, totalTimeSec: 30 }));
    const batch = writeBatch(db);
    batch.delete(doc(db, `progress/ada/items/${KEY}`));
    batch.update(doc(db, 'summaries/ada'), new FieldPath('items', KEY), deleteField());
    await assertSucceeds(batch.commit());
    await assertFails(updateDoc(doc(as(OTHER), 'summaries/ada'), new FieldPath('items', 'quiz:x'), deleteField()));
  });

  it('carries the student’s batches and name, which instructors query by batch', async () => {
    const ref = doc(as(STUDENT), 'summaries/ada');
    await assertSucceeds(setDoc(ref, summary({ batches: ['ds'], name: 'Ada' })));
    await assertSucceeds(setDoc(ref, { batches: ['ds', 'da'], name: 'Ada L.', lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { batches: 'ds', lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { name: '', lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { batches: Array.from({ length: 21 }, (_, i) => `b${i}`), lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertSucceeds(getDocs(query(collection(instructor(), 'summaries'), where('batches', 'array-contains', 'ds'))));
    await assertFails(getDocs(query(collection(as(OTHER), 'summaries'), where('batches', 'array-contains', 'ds'))));
  });

  it('keeps streaks, XP and badges in `game`; saving badges leaves the last activity alone', async () => {
    const ref = doc(as(STUDENT), 'summaries/ada');
    await assertSucceeds(setDoc(ref, summary({ game: { xp: 12, days: ['2026-12-02'], best: 1, cap: { [KEY]: { d: '2026-12-02', xp: 12 } } } })));
    await assertSucceeds(setDoc(ref, { game: { xp: increment(5), topics: { sql: { c: 1, n: 2 } }, live: { s1: '2026-12-02' } }, lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertSucceeds(setDoc(ref, { game: { badges: { 'first-quiz': Date.now() } } }, { merge: true }));
    // Live games played (step 27).
    await assertSucceeds(setDoc(ref, { game: { games: { s1: { m: 'teams', w: true } } }, lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { game: { coins: 5 }, lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { game: { xp: -1 }, lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { game: { days: Array.from({ length: 401 }, () => '2026-12-02') }, lastActiveAt: serverTimestamp() }, { merge: true }));
    await assertFails(setDoc(ref, { lastActiveAt: Timestamp.fromMillis(0) }, { merge: true }));
    await assertFails(setDoc(doc(as(OTHER), 'summaries/bob'), { items: {}, totalTimeSec: 0, lastActiveAt: Timestamp.fromMillis(0) }));
  });

  it('instructors read every summary; students only their own', async () => {
    await setDoc(doc(as(STUDENT), 'summaries/ada'), summary());
    await assertSucceeds(getDoc(doc(instructor(), 'summaries/ada')));
    await assertFails(getDoc(doc(as(OTHER), 'summaries/ada')));
  });
});
