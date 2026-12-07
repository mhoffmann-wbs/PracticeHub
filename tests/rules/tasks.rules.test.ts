import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

// Assignments (step 35): batches/{b}/tasks with submissions, files, rounds, ratings and peer reviews.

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
const colleague = () => as('colleague', '1002');

const task = (over: Record<string, unknown> = {}) => ({
  title: 'Reply to the text',
  body: 'Read it and reply.',
  dueAt: Timestamp.fromMillis(Date.now() + 86_400_000),
  optional: false,
  answer: 'both',
  accept: [],
  showRating: false,
  resources: [],
  starter: null,
  owners: ['teacher'],
  groups: null,
  peerReview: 1,
  peerStarted: false,
  status: 'published',
  createdBy: 'teacher',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...over,
});

const submission = (uid: string, over: Record<string, unknown> = {}) => ({
  members: [uid],
  round: 1,
  status: 'submitted',
  text: 'My answer',
  files: [{ name: 'a.py', size: 10 }],
  submittedAt: serverTimestamp(),
  submittedBy: uid,
  name: uid,
  dueAt: null,
  feedback: null,
  rating: null,
  reviewedAt: null,
  updatedAt: serverTimestamp(),
  ...over,
});

const zip = (size = 100) => ({ data: Bytes.fromUint8Array(new Uint8Array(size)) });

/** A submission with its files, as the app writes it. */
function handIn(db: ReturnType<typeof as>, path: string, uid: string, over: Record<string, unknown> = {}, round = 1, size = 100) {
  const batch = writeBatch(db);
  batch.set(doc(db, path), submission(uid, over));
  batch.set(doc(db, `${path}/files/r${round}`), zip(size));
  return batch.commit();
}

/** A hand-in with the anonymous copy peer reviewers read. */
function handInWithCopy(db: ReturnType<typeof as>, path: string, uid: string, copy: Record<string, unknown> = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, path), submission(uid));
  batch.set(doc(db, `${path}/files/r1`), zip());
  batch.set(doc(db, `${path}/forPeers/answer`), { text: 'My answer', files: [{ name: 'a.py', size: 10 }], round: 1, ...copy });
  return batch.commit();
}

const T = 'batches/ds/tasks/t1';

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'batches/ds'), { name: 'DS', course: 'data-science', instructorEmails: [], archived: false, allowGuests: true, createdAt: Timestamp.now(), createdBy: 'teacher' });
    for (const uid of ['ada', 'bob', 'cy']) await setDoc(doc(db, `batches/ds/members/${uid}`), { uid, displayName: uid, code: 'abcde12345', joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'batches/ds/guests/gus'), { alias: 'Gus', code: 'abcde12345', joinedAt: Timestamp.now() });
    const created = { createdAt: Timestamp.now(), updatedAt: Timestamp.now() };
    await setDoc(doc(db, T), { ...task(), ...created });
    await setDoc(doc(db, 'batches/ds/tasks/draft'), { ...task({ status: 'draft' }), ...created });
    await setDoc(doc(db, 'batches/ds/tasks/old'), { ...task({ status: 'archived' }), ...created });
    await setDoc(doc(db, 'batches/ds/tasks/group'), { ...task({ groups: { g1: { name: 'Group 1', members: ['ada', 'bob'] }, g2: { name: 'Group 2', members: ['cy'] } } }), ...created });
  });
});

describe('tasks', () => {
  it('instructors create tasks they own; owners change them, others cannot', async () => {
    await assertSucceeds(setDoc(doc(teacher(), 'batches/ds/tasks/new'), task()));
    await assertFails(setDoc(doc(teacher(), 'batches/ds/tasks/x1'), task({ owners: ['colleague'] })));
    await assertFails(setDoc(doc(teacher(), 'batches/ds/tasks/x2'), task({ createdBy: 'colleague' })));
    await assertFails(setDoc(doc(teacher(), 'batches/ds/tasks/x3'), task({ peerReview: 9 })));
    await assertFails(setDoc(doc(teacher(), 'batches/ds/tasks/x4'), task({ extra: true })));
    await assertFails(setDoc(doc(as('ada'), 'batches/ds/tasks/x5'), task({ createdBy: 'ada', owners: ['ada'] })));
    await assertSucceeds(updateDoc(doc(teacher(), T), { owners: ['teacher', 'colleague'], updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(colleague(), T), { title: 'Changed', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(as('other', '1001'), 'batches/ds/tasks/old'), { title: 'x', updatedAt: serverTimestamp() }));
  });

  it('only drafts are deleted, by an owner', async () => {
    await assertFails(deleteDoc(doc(colleague(), 'batches/ds/tasks/draft')));
    await assertFails(deleteDoc(doc(teacher(), T)));
    await assertSucceeds(deleteDoc(doc(teacher(), 'batches/ds/tasks/draft')));
  });

  it('members and guests see published and archived tasks, not drafts; others nothing', async () => {
    await assertSucceeds(getDoc(doc(as('ada'), T)));
    await assertSucceeds(getDoc(doc(guest('gus'), T)));
    await assertFails(getDoc(doc(as('ada'), 'batches/ds/tasks/draft')));
    await assertSucceeds(getDocs(query(collection(as('ada'), 'batches/ds/tasks'), where('status', 'in', ['published', 'archived']))));
    await assertFails(getDocs(collection(as('ada'), 'batches/ds/tasks')));
    await assertFails(getDoc(doc(as('stranger'), T)));
    await assertSucceeds(getDocs(query(collectionGroup(teacher(), 'tasks'), where('owners', 'array-contains', 'teacher'))));
    await assertFails(getDocs(query(collectionGroup(as('ada'), 'tasks'), where('owners', 'array-contains', 'teacher'))));
  });

  it('owners write the starter file; members read it', async () => {
    await assertSucceeds(setDoc(doc(teacher(), `${T}/files/starter`), zip()));
    await assertFails(setDoc(doc(teacher(), `${T}/files/starter`), zip(1_000_001)));
    await assertFails(setDoc(doc(colleague(), `${T}/files/starter`), zip()));
    await assertSucceeds(getDoc(doc(as('ada'), `${T}/files/starter`)));
    await assertFails(getDoc(doc(as('stranger'), `${T}/files/starter`)));
  });
});

describe('submissions', () => {
  it('a member hands in and replaces their own until it is rated', async () => {
    const path = `${T}/submissions/ada`;
    await assertSucceeds(handIn(as('ada'), path, 'ada'));
    await assertSucceeds(handIn(as('ada'), path, 'ada', { text: 'Better' }));
    await assertSucceeds(getDoc(doc(as('ada'), path)));
    await assertSucceeds(getDocs(query(collectionGroup(as('ada'), 'submissions'), where('members', 'array-contains', 'ada'))));
    await assertFails(getDoc(doc(as('bob'), path)));
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), path), { status: 'reviewed' }));
    await assertFails(handIn(as('ada'), path, 'ada', { text: 'Too late' }));
  });

  it('rejects submissions for others, faked review fields, drafts, archived tasks, guests and big files', async () => {
    await assertFails(handIn(as('bob'), `${T}/submissions/ada`, 'bob', { members: ['ada'] }));
    await assertFails(handIn(as('ada'), `${T}/submissions/ada`, 'ada', { rating: 'complete' }));
    await assertFails(handIn(as('ada'), `${T}/submissions/ada`, 'ada', { feedback: 'Great' }));
    await assertFails(handIn(as('ada'), `${T}/submissions/ada`, 'ada', { round: 2 }, 2));
    await assertFails(handIn(as('ada'), 'batches/ds/tasks/draft/submissions/ada', 'ada'));
    await assertFails(handIn(as('ada'), 'batches/ds/tasks/old/submissions/ada', 'ada'));
    await assertFails(handIn(guest('gus'), `${T}/submissions/gus`, 'gus'));
    await assertFails(handIn(as('stranger'), `${T}/submissions/stranger`, 'stranger'));
    await assertFails(handIn(as('ada'), `${T}/submissions/ada`, 'ada', {}, 1, 1_000_001));
    await assertFails(handIn(as('ada'), `${T}/submissions/ada`, 'ada', {}, 2));
  });

  it('group members hand in one submission together', async () => {
    const path = 'batches/ds/tasks/group/submissions/g1';
    await assertSucceeds(handIn(as('ada'), path, 'ada', { members: ['ada', 'bob'] }));
    await assertSucceeds(handIn(as('bob'), path, 'bob', { members: ['ada', 'bob'], text: 'Edited by Bob' }));
    await assertSucceeds(getDoc(doc(as('bob'), `${path}/files/r1`)));
    await assertFails(getDoc(doc(as('cy'), path)));
    await assertFails(handIn(as('cy'), path, 'cy', { members: ['ada', 'bob'] }));
    await assertFails(handIn(as('cy'), 'batches/ds/tasks/group/submissions/g2', 'cy', { members: ['ada'] }));
    await assertFails(handIn(as('ada'), 'batches/ds/tasks/group/submissions/ada', 'ada'));
  });

  it('owners rate and send back; the student hands in round 2', async () => {
    const path = `${T}/submissions/ada`;
    await handIn(as('ada'), path, 'ada');
    const review = { status: 'reopened', round: 2, dueAt: Timestamp.fromMillis(Date.now() + 86_400_000), feedback: 'Add tests', rating: null, reviewedAt: serverTimestamp(), updatedAt: serverTimestamp() };
    // The task hides ratings, so none on the submission.
    await assertFails(updateDoc(doc(teacher(), path), { ...review, rating: 'partial' }));
    await assertFails(updateDoc(doc(colleague(), path), review));
    await assertFails(updateDoc(doc(as('ada'), path), review));
    await assertFails(updateDoc(doc(teacher(), path), { ...review, round: 5 }));
    await assertFails(updateDoc(doc(teacher(), path), { ...review, text: 'rewritten' }));
    const t = teacher();
    const batch = writeBatch(t);
    batch.update(doc(t, path), review);
    batch.set(doc(t, `${path}/rounds/1`), { round: 1, text: 'My answer', files: [], submittedAt: null, rating: null, feedback: 'Add tests', reviewedAt: serverTimestamp() });
    batch.set(doc(t, `${T}/private/ratings`), { ratings: { ada: { rating: 'partial', round: 1 } } });
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDoc(doc(as('ada'), `${path}/rounds/1`)));
    await assertFails(getDoc(doc(as('ada'), `${T}/private/ratings`)));
    await assertSucceeds(getDoc(doc(colleague(), `${T}/private/ratings`)));
    // Round 2, as the app writes it: the answer fields and the round's files.
    const ada = as('ada');
    const again = writeBatch(ada);
    again.update(doc(ada, path), { status: 'submitted', text: 'With tests', submittedAt: serverTimestamp(), submittedBy: 'ada', name: 'Ada', updatedAt: serverTimestamp() });
    again.set(doc(ada, `${path}/files/r2`), zip());
    await assertSucceeds(again.commit());
  });

  it('owners rate a student who handed in nothing; ratings show when the task shows them', async () => {
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), T), { showRating: true }));
    const missing = { ...submission('cy'), status: 'reviewed', text: '', files: [], submittedAt: null, submittedBy: null, name: '', rating: 'missing', feedback: null, reviewedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(teacher(), `${T}/submissions/cy`), missing));
    await assertFails(setDoc(doc(teacher(), `${T}/submissions/bob`), { ...missing, members: ['ada'] }));
    await assertFails(handIn(as('cy'), `${T}/submissions/cy`, 'cy'));
  });

  it('instructors list submissions waiting for review; students cannot', async () => {
    await handIn(as('ada'), `${T}/submissions/ada`, 'ada');
    await assertSucceeds(getDocs(query(collectionGroup(colleague(), 'submissions'), where('status', '==', 'submitted'))));
    await assertFails(getDocs(query(collectionGroup(as('ada'), 'submissions'), where('status', '==', 'submitted'))));
  });

  it('students delete their own individual submission, not group ones', async () => {
    await handIn(as('ada'), `${T}/submissions/ada`, 'ada');
    await handIn(as('ada'), 'batches/ds/tasks/group/submissions/g1', 'ada', { members: ['ada', 'bob'] });
    await assertSucceeds(deleteDoc(doc(as('ada'), `${T}/submissions/ada/files/r1`)));
    await assertSucceeds(deleteDoc(doc(as('ada'), `${T}/submissions/ada`)));
    await assertFails(deleteDoc(doc(as('ada'), 'batches/ds/tasks/group/submissions/g1')));
  });
});

describe('peer review', () => {
  beforeEach(async () => {
    await handIn(as('ada'), `${T}/submissions/ada`, 'ada');
    await handIn(as('bob'), `${T}/submissions/bob`, 'bob');
  });

  it('owners hand out reviews; reviewers read and comment on their targets only', async () => {
    await assertFails(setDoc(doc(as('ada'), `${T}/peers/ada`), { uid: 'ada', targets: ['bob'] }));
    await assertSucceeds(setDoc(doc(teacher(), `${T}/peers/ada`), { uid: 'ada', targets: ['bob'] }));
    await assertSucceeds(getDocs(query(collectionGroup(as('ada'), 'peers'), where('uid', '==', 'ada'))));
    // The submission names its author and carries feedback: reviewers read the anonymous copy.
    await assertFails(getDoc(doc(as('ada'), `${T}/submissions/bob`)));
    await assertSucceeds(getDoc(doc(as('ada'), `${T}/submissions/bob/forPeers/answer`)));
    await assertSucceeds(getDoc(doc(as('ada'), `${T}/submissions/bob/files/r1`)));
    await assertFails(getDoc(doc(as('cy'), `${T}/submissions/bob`)));
    await assertFails(getDoc(doc(as('cy'), `${T}/submissions/bob/forPeers/answer`)));
    const review = { uid: 'ada', comment: 'Nice plot', createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(as('ada'), `${T}/submissions/bob/peerReviews/ada`), review));
    await assertFails(setDoc(doc(as('ada'), `${T}/submissions/ada/peerReviews/ada`), review));
    await assertFails(setDoc(doc(as('cy'), `${T}/submissions/bob/peerReviews/cy`), { ...review, uid: 'cy' }));
    await assertFails(setDoc(doc(as('ada'), `${T}/submissions/bob/peerReviews/ada`), { ...review, comment: '' }));
    await assertSucceeds(getDocs(collection(as('bob'), `${T}/submissions/bob/peerReviews`)));
    await assertSucceeds(getDocs(query(collectionGroup(as('ada'), 'peerReviews'), where('uid', '==', 'ada'))));
    await assertFails(getDocs(collection(as('cy'), `${T}/submissions/bob/peerReviews`)));
  });

  it('the copy for reviewers matches the submission', async () => {
    await assertFails(handInWithCopy(as('cy'), `${T}/submissions/cy`, 'cy', { text: 'Something else' }));
    await assertFails(handInWithCopy(as('cy'), `${T}/submissions/cy`, 'cy', { name: 'cy' }));
    await assertSucceeds(handInWithCopy(as('cy'), `${T}/submissions/cy`, 'cy'));
    // Only with a hand-in: not on its own, and not to someone else's submission.
    await assertFails(setDoc(doc(as('ada'), `${T}/submissions/ada/forPeers/answer`), { text: 'My answer', files: [{ name: 'a.py', size: 10 }], round: 1 }));
    await assertFails(setDoc(doc(as('ada'), `${T}/submissions/bob/forPeers/answer`), { text: 'My answer', files: [{ name: 'a.py', size: 10 }], round: 1 }));
    // Owners copy submissions handed in before peer review began.
    await assertSucceeds(setDoc(doc(teacher(), `${T}/submissions/bob/forPeers/answer`), { text: 'My answer', files: [{ name: 'a.py', size: 10 }], round: 1 }));
    await assertFails(setDoc(doc(teacher(), `${T}/submissions/bob/forPeers/answer`), { text: 'Edited', files: [{ name: 'a.py', size: 10 }], round: 1 }));
    await assertSucceeds(getDoc(doc(as('bob'), `${T}/submissions/bob/forPeers/answer`)));
  });
});

describe('storage (step 37)', () => {
  it('students store zip sizes; owners delete the files and note when', async () => {
    const path = `${T}/submissions/ada`;
    await assertSucceeds(handIn(as('ada'), path, 'ada', { storedPrev: 0, storedNow: 100 }));
    await assertFails(handIn(as('ada'), path, 'ada', { storedNow: 2_000_000 }));
    await assertFails(handIn(as('ada'), path, 'ada', { storedNow: -1 }));
    await assertFails(deleteDoc(doc(colleague(), `${path}/files/r1`)));
    await assertSucceeds(deleteDoc(doc(teacher(), `${path}/files/r1`)));
    await assertSucceeds(updateDoc(doc(teacher(), T), { filesDeletedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(teacher(), T), { filesDeletedAt: 'yesterday', updatedAt: serverTimestamp() }));
  });
});

describe('automatic checks (step 36)', () => {
  const checks = { language: 'python', dataset: null, packages: ['pandas'], checks: [{ id: 'c1', title: 'Rows', code: 'assert len(df) == 3' }], updatedAt: serverTimestamp() };

  it('a new task is created together with its checks and starter file', async () => {
    const db = teacher();
    const batch = writeBatch(db);
    batch.set(doc(db, 'batches/ds/tasks/fresh'), task());
    batch.set(doc(db, 'batches/ds/tasks/fresh/private/checks'), checks);
    batch.set(doc(db, 'batches/ds/tasks/fresh/files/starter'), zip());
    await assertSucceeds(batch.commit());
  });

  it('owners write checks and results; instructors read them; students never', async () => {
    await assertSucceeds(setDoc(doc(teacher(), `${T}/private/checks`), checks));
    await assertFails(setDoc(doc(teacher(), `${T}/private/checks`), { ...checks, language: 'r' }));
    await assertFails(setDoc(doc(teacher(), `${T}/private/checks`), { ...checks, extra: 1 }));
    await assertFails(setDoc(doc(colleague(), `${T}/private/checks`), checks));
    await assertSucceeds(setDoc(doc(teacher(), `${T}/private/checkResults`), { results: { ada: { round: 1, submittedAt: 1, version: 'v', results: [] } } }));
    await assertFails(setDoc(doc(teacher(), `${T}/private/other`), { results: {} }));
    await assertSucceeds(getDoc(doc(colleague(), `${T}/private/checks`)));
    await assertFails(getDoc(doc(as('ada'), `${T}/private/checks`)));
    await assertFails(getDoc(doc(as('ada'), `${T}/private/checkResults`)));
  });
});

describe('instructors directory', () => {
  it('instructors list themselves; students cannot read or write it', async () => {
    await assertSucceeds(setDoc(doc(teacher(), 'instructors/teacher'), { name: 'Teacher', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(teacher(), 'instructors/colleague'), { name: 'Fake', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(as('ada'), 'instructors/ada'), { name: 'Ada', updatedAt: serverTimestamp() }));
    await assertSucceeds(getDocs(collection(colleague(), 'instructors')));
    await assertFails(getDocs(collection(as('ada'), 'instructors')));
  });
});
