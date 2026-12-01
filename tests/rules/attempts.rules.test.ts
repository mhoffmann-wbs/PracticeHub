import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const as = (uid: string, github?: string) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.org`,
      firebase: { sign_in_provider: 'password', identities: { email: [`${uid}@example.org`], ...(github ? { 'github.com': [github] } : {}) } },
    })
    .firestore();

const attempt = (uid: string, over: Record<string, unknown> = {}) => ({
  uid,
  contentKey: 'quiz:uml-clustering',
  title: 'Unsupervised learning',
  mode: 'self',
  startedAt: Timestamp.fromMillis(Date.now() - 60_000),
  submittedAt: serverTimestamp(),
  answers: { 'q-1': 'o-abc' },
  results: { 'q-1': { correct: true, points: 1 } },
  points: 1,
  maxPoints: 2,
  percent: 50,
  answered: 1,
  answerable: 2,
  ...over,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('quiz attempts', () => {
  it('a student saves their own attempt once, and can delete but not change it', async () => {
    const ref = doc(as('ada'), 'attempts/a1');
    await assertSucceeds(setDoc(ref, attempt('ada')));
    await assertFails(updateDoc(ref, { points: 2 }));
    await assertSucceeds(deleteDoc(ref));
    await assertSucceeds(addDoc(collection(as('ada'), 'attempts'), attempt('ada', { percent: null, points: 0, maxPoints: 0 })));
  });

  it('rejects attempts for others, faked times or scores, unknown modes and extra fields', async () => {
    const db = as('ada');
    await assertFails(setDoc(doc(db, 'attempts/x1'), attempt('bob')));
    await assertFails(setDoc(doc(db, 'attempts/x2'), attempt('ada', { submittedAt: Timestamp.fromMillis(0) })));
    await assertFails(setDoc(doc(db, 'attempts/x3'), attempt('ada', { startedAt: Timestamp.fromMillis(Date.now() + 3_600_000) })));
    await assertFails(setDoc(doc(db, 'attempts/x4'), attempt('ada', { points: 5, maxPoints: 2 })));
    await assertFails(setDoc(doc(db, 'attempts/x5'), attempt('ada', { mode: 'live' })));
    await assertFails(setDoc(doc(db, 'attempts/x6'), attempt('ada', { grade: 'A' })));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'attempts/x7'), attempt('ada')));
  });

  it('students read and list only their own attempts; instructors read all', async () => {
    await setDoc(doc(as('ada'), 'attempts/a1'), attempt('ada'));
    await setDoc(doc(as('bob'), 'attempts/b1'), attempt('bob'));
    await assertSucceeds(getDoc(doc(as('ada'), 'attempts/a1')));
    await assertFails(getDoc(doc(as('ada'), 'attempts/b1')));
    await assertSucceeds(getDocs(query(collection(as('ada'), 'attempts'), where('uid', '==', 'ada'))));
    await assertFails(getDocs(collection(as('ada'), 'attempts')));
    await assertSucceeds(getDocs(collection(as('teacher', '1001'), 'attempts')));
  });
});
