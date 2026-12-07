import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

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

const report = (over: Record<string, unknown> = {}) => ({
  contentKey: 'quiz:uml-clustering',
  itemId: 'q-71c0',
  excerpt: 'What kind of algorithm is KMeans?',
  category: 'wrong',
  message: 'Option B is right too.',
  version: 'abc123',
  uid: 'ada',
  displayName: 'Ada',
  createdAt: serverTimestamp(),
  status: 'open',
  reply: null,
  updatedAt: serverTimestamp(),
  ...over,
});

/** A report with its rate-limit counter, as the app writes it. */
function send(db: ReturnType<typeof as>, uid: string, id: string, limit: Record<string, unknown>, over: Record<string, unknown> = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'reports', id), report({ uid, ...over }));
  batch.set(doc(db, 'users', uid, 'limits', 'reports'), { last: id, ...limit });
  return batch.commit();
}
const first = { windowStart: serverTimestamp(), count: 1 };

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('reports', () => {
  it('a student reports a problem together with the counter', async () => {
    await assertSucceeds(send(as(STUDENT), 'ada', 'r1', first));
    await assertSucceeds(send(as(STUDENT), 'ada', 'r2', { windowStart: (await counter()).windowStart, count: 2 }));
  });

  it('rejects reports without the counter, for others, with faked fields or answered already', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(doc(db, 'reports', 'r1'), report()));
    await assertFails(send(db, 'ada', 'r1', first, { uid: 'bob' }));
    await assertFails(send(as(OTHER), 'ada', 'r1', first));
    await assertFails(send(db, 'ada', 'r1', first, { status: 'fixed' }));
    await assertFails(send(db, 'ada', 'r1', first, { reply: 'Thanks' }));
    await assertFails(send(db, 'ada', 'r1', first, { category: 'rude' }));
    await assertFails(send(db, 'ada', 'r1', first, { message: 'x'.repeat(1001) }));
    await assertFails(send(db, 'ada', 'r1', first, { createdAt: Timestamp.fromMillis(0) }));
    await assertFails(send(db, 'ada', 'r1', first, { priority: 'high' }));
    // The counter must name the report it comes with.
    const batch = writeBatch(db);
    batch.set(doc(db, 'reports', 'r1'), report());
    batch.set(doc(db, 'users', 'ada', 'limits', 'reports'), { ...first, last: 'r9' });
    await assertFails(batch.commit());
  });

  it('allows 10 reports a day, then again after 24 hours', async () => {
    const db = as(STUDENT);
    await send(db, 'ada', 'r1', first);
    const { windowStart } = await counter();
    for (let n = 2; n <= 10; n++) await assertSucceeds(send(db, 'ada', `r${n}`, { windowStart, count: n }));
    await assertFails(send(db, 'ada', 'r11', { windowStart, count: 11 }));
    // Starting a new window early, or skipping the count, doesn't work.
    await assertFails(send(db, 'ada', 'r11', first));
    await assertFails(send(db, 'ada', 'r11', { windowStart, count: 10 }));
    // A day later the window starts over.
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'users/ada/limits/reports'), { windowStart: Timestamp.fromMillis(Date.now() - 25 * 3600_000) }));
    await assertSucceeds(send(db, 'ada', 'r11', first));
  });

  it('the counter moves only with a new report', async () => {
    const db = as(STUDENT);
    await send(db, 'ada', 'r1', first);
    const { windowStart } = await counter();
    await assertFails(updateDoc(doc(db, 'users/ada/limits/reports'), { count: 2, last: 'r1' }));
    await assertFails(send(db, 'ada', 'r1', { windowStart, count: 2 }));
    await assertFails(getDoc(doc(as(OTHER), 'users/ada/limits/reports')));
  });

  it('the reporter and instructors read it, others don\'t', async () => {
    await send(as(STUDENT), 'ada', 'r1', first);
    await assertSucceeds(getDoc(doc(as(STUDENT), 'reports/r1')));
    await assertSucceeds(getDocs(query(collection(as(STUDENT), 'reports'), where('uid', '==', 'ada'))));
    await assertSucceeds(getDocs(query(collection(instructor(), 'reports'), where('status', '==', 'open'))));
    await assertFails(getDoc(doc(as(OTHER), 'reports/r1')));
    await assertFails(getDocs(collection(as(STUDENT), 'reports')));
  });

  it('instructors set the status and reply; nothing else changes', async () => {
    await send(as(STUDENT), 'ada', 'r1', first);
    const ref = doc(instructor(), 'reports/r1');
    await assertSucceeds(updateDoc(ref, { status: 'fixed', reply: 'Fixed, thanks!', updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref, { status: 'open', reply: null, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { status: 'closed', updatedAt: serverTimestamp() }));
    // The pull request that answers it.
    await assertSucceeds(updateDoc(ref, { pull: 42, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref, { pull: null, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { pull: 'main', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { pull: 0, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(as(STUDENT), 'reports/r1'), { pull: 42, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { status: 'fixed' }));
    await assertFails(updateDoc(ref, { message: 'edited', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(as(STUDENT), 'reports/r1'), { status: 'fixed', updatedAt: serverTimestamp() }));
  });

  it('the reporter deletes their own (with their account); instructors may delete any', async () => {
    await send(as(STUDENT), 'ada', 'r1', first);
    await send(as(STUDENT), 'ada', 'r2', { windowStart: (await counter()).windowStart, count: 2 });
    await assertFails(deleteDoc(doc(as(OTHER), 'reports/r1')));
    await assertSucceeds(deleteDoc(doc(as(STUDENT), 'reports/r1')));
    await assertSucceeds(deleteDoc(doc(instructor(), 'reports/r2')));
  });

  it('the counter goes only with the account, so it can’t be reset', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users/ada'), { displayName: 'Ada' }));
    await send(as(STUDENT), 'ada', 'r1', first);
    await assertFails(deleteDoc(doc(as(STUDENT), 'users/ada/limits/reports')));
    const db = as(STUDENT);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users/ada/limits/reports'));
    batch.delete(doc(db, 'users/ada'));
    await assertSucceeds(batch.commit());
  });
});

async function counter(): Promise<{ windowStart: Timestamp; count: number }> {
  let data: { windowStart: Timestamp; count: number } | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    data = (await getDoc(doc(ctx.firestore(), 'users/ada/limits/reports'))).data() as typeof data;
  });
  expect(data).toBeDefined();
  return data!;
}
