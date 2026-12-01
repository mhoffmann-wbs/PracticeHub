import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

// Runs against the Firestore emulator with firestore.test.rules, whose instructors are the
// GitHub ids TEST_INSTRUCTOR_GITHUB_IDS from scripts/rules.ts.
let env: RulesTestEnvironment;

interface TestUser {
  uid: string;
  email: string;
  /** Numeric id of the linked GitHub account, if any. */
  github?: string;
}

const INSTRUCTOR: TestUser = { uid: 'teacher', email: 'instructor@practicehub.test', github: '1001' };
const STUDENT: TestUser = { uid: 'ada', email: 'ada@example.org' };
const OTHER: TestUser = { uid: 'bob', email: 'bob@example.org' };

const as = (user: TestUser) =>
  env
    .authenticatedContext(user.uid, {
      email: user.email,
      email_verified: true,
      firebase: {
        sign_in_provider: 'password',
        identities: { email: [user.email], ...(user.github ? { 'github.com': [user.github] } : {}) },
      },
    })
    .firestore();

const inDays = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000);

const profile = (email: string) => ({ displayName: 'Ada', email, locale: 'en', hideFromLeaderboards: false, createdAt: serverTimestamp() });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-practicehub',
    firestore: { rules: readFileSync('firestore.test.rules', 'utf8') },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const batch = { name: 'DS-2026-09', course: 'data-science', instructorEmails: [], archived: false, createdAt: Timestamp.now(), createdBy: INSTRUCTOR.uid };
    await setDoc(doc(db, 'batches/ds'), batch);
    await setDoc(doc(db, 'batches/old'), { ...batch, name: 'Old', archived: true });
    await setDoc(doc(db, 'joinCodes/abcde12345'), { batchId: 'ds', expiresAt: inDays(30), createdBy: INSTRUCTOR.uid, createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes/expired999'), { batchId: 'ds', expiresAt: inDays(-1), createdBy: INSTRUCTOR.uid, createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes/oldbatch12'), { batchId: 'old', expiresAt: inDays(30), createdBy: INSTRUCTOR.uid, createdAt: Timestamp.now() });
    await setDoc(doc(db, 'users/bob'), { ...profile(OTHER.email), createdAt: Timestamp.now() });
  });
});

const join = (user: { uid: string; email: string }, batchId: string, code: string) => {
  const db = as(user);
  const batch = writeBatch(db);
  batch.set(doc(db, `batches/${batchId}/members/${user.uid}`), { uid: user.uid, displayName: 'Ada', code, joinedAt: serverTimestamp() });
  batch.set(doc(db, `users/${user.uid}/batches/${batchId}`), { joinedAt: serverTimestamp() });
  return batch.commit();
};

describe('instructor role', () => {
  it('needs a linked GitHub account on the allowlist', async () => {
    await assertSucceeds(getDoc(doc(as(INSTRUCTOR), 'meta/instructorProbe')));
    await assertSucceeds(getDoc(doc(as({ uid: 'teacher2', email: 'two@example.org', github: '1002' }), 'meta/instructorProbe')));
    await assertFails(getDoc(doc(as(STUDENT), 'meta/instructorProbe')));
    await assertFails(getDoc(doc(as({ ...STUDENT, github: '4242' }), 'meta/instructorProbe')));
  });

  it('the instructor email alone is not enough', async () => {
    await assertFails(getDoc(doc(as({ ...INSTRUCTOR, github: undefined }), 'meta/instructorProbe')));
    await assertFails(getDoc(doc(as({ ...INSTRUCTOR, github: undefined }), 'users/bob')));
  });
});

describe('profiles', () => {
  it('a user creates and edits their own profile with their own email', async () => {
    const db = as(STUDENT);
    await assertSucceeds(setDoc(doc(db, 'users/ada'), profile(STUDENT.email)));
    await assertSucceeds(updateDoc(doc(db, 'users/ada'), { displayName: 'Ada L.', hideFromLeaderboards: true }));
    await assertFails(updateDoc(doc(db, 'users/ada'), { email: 'other@example.org' }));
    await assertFails(updateDoc(doc(db, 'users/ada'), { role: 'instructor' }));
  });

  it('rejects someone else’s email, extra fields and invalid values', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(doc(db, 'users/ada'), profile('someone@example.org')));
    await assertFails(setDoc(doc(db, 'users/ada'), { ...profile(STUDENT.email), isInstructor: true }));
    await assertFails(setDoc(doc(db, 'users/ada'), { ...profile(STUDENT.email), locale: 'fr' }));
    await assertFails(setDoc(doc(db, 'users/ada'), { ...profile(STUDENT.email), displayName: '' }));
    await assertFails(setDoc(doc(db, 'users/bob2'), profile(STUDENT.email)));
  });

  it('students read only their own profile; instructors read all', async () => {
    await assertFails(getDoc(doc(as(STUDENT), 'users/bob')));
    await assertFails(getDocs(collection(as(STUDENT), 'users')));
    await assertSucceeds(getDoc(doc(as(INSTRUCTOR), 'users/bob')));
    await assertSucceeds(getDocs(collection(as(INSTRUCTOR), 'users')));
  });
});

describe('batches', () => {
  it('only instructors create batches; batches are never deleted', async () => {
    const batch = { name: 'DA-2027-01', course: 'data-analytics', startDate: '2027-01-10', instructorEmails: [], archived: false, createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(as(STUDENT), 'batches/new'), { ...batch, createdBy: STUDENT.uid }));
    await assertSucceeds(setDoc(doc(as(INSTRUCTOR), 'batches/new'), { ...batch, createdBy: INSTRUCTOR.uid }));
    await assertFails(setDoc(doc(as(INSTRUCTOR), 'batches/bad'), { ...batch, createdBy: INSTRUCTOR.uid, startDate: 'next week' }));
    await assertSucceeds(updateDoc(doc(as(INSTRUCTOR), 'batches/new'), { archived: true }));
    await assertFails(deleteDoc(doc(as(INSTRUCTOR), 'batches/new')));
  });

  it('students read a batch only once they are members', async () => {
    await assertFails(getDoc(doc(as(STUDENT), 'batches/ds')));
    await assertSucceeds(join(STUDENT, 'ds', 'abcde12345'));
    await assertSucceeds(getDoc(doc(as(STUDENT), 'batches/ds')));
    await assertFails(getDoc(doc(as(STUDENT), 'batches/old')));
  });
});

describe('joining with a batch password', () => {
  it('works with a valid code for that batch', async () => {
    await assertSucceeds(join(STUDENT, 'ds', 'abcde12345'));
    await assertSucceeds(getDoc(doc(as(STUDENT), 'users/ada/batches/ds')));
  });

  it('fails with an unknown, expired or other batch’s code, or for an archived batch', async () => {
    await assertFails(join(STUDENT, 'ds', 'wrongcode1'));
    await assertFails(join(STUDENT, 'ds', 'expired999'));
    await assertFails(join(STUDENT, 'ds', 'oldbatch12'));
    await assertFails(join(STUDENT, 'old', 'oldbatch12'));
  });

  it('cannot join someone else, fake the join time, or add the mirror without membership', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(doc(db, 'batches/ds/members/bob'), { uid: 'bob', displayName: 'Bob', code: 'abcde12345', joinedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db, 'batches/ds/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'abcde12345', joinedAt: Timestamp.fromMillis(0) }));
    await assertFails(setDoc(doc(db, 'users/ada/batches/ds'), { joinedAt: serverTimestamp() }));
  });

  it('members can leave; instructors can remove them; others cannot', async () => {
    await join(STUDENT, 'ds', 'abcde12345');
    await join(OTHER, 'ds', 'abcde12345');
    await assertFails(deleteDoc(doc(as(OTHER), 'batches/ds/members/ada')));
    await assertSucceeds(deleteDoc(doc(as(STUDENT), 'batches/ds/members/ada')));
    await assertSucceeds(deleteDoc(doc(as(INSTRUCTOR), 'batches/ds/members/bob')));
    await assertSucceeds(deleteDoc(doc(as(INSTRUCTOR), 'users/bob/batches/ds')));
  });

  it('member lists are for instructors only', async () => {
    await join(STUDENT, 'ds', 'abcde12345');
    await assertFails(getDocs(collection(as(STUDENT), 'batches/ds/members')));
    await assertSucceeds(getDocs(collection(as(INSTRUCTOR), 'batches/ds/members')));
  });
});

describe('join codes', () => {
  it('anyone signed in can look up a code they know, but not list codes', async () => {
    await assertSucceeds(getDoc(doc(as(STUDENT), 'joinCodes/abcde12345')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'joinCodes/abcde12345')));
    await assertFails(getDocs(collection(as(STUDENT), 'joinCodes')));
    await assertSucceeds(getDocs(collection(as(INSTRUCTOR), 'joinCodes')));
  });

  it('only instructors create codes, for existing batches, with valid ids', async () => {
    const code = { batchId: 'ds', expiresAt: inDays(10), createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(as(STUDENT), 'joinCodes/mycode1234'), { ...code, createdBy: STUDENT.uid }));
    await assertSucceeds(setDoc(doc(as(INSTRUCTOR), 'joinCodes/newcode123'), { ...code, createdBy: INSTRUCTOR.uid }));
    await assertFails(setDoc(doc(as(INSTRUCTOR), 'joinCodes/short'), { ...code, createdBy: INSTRUCTOR.uid }));
    await assertFails(setDoc(doc(as(INSTRUCTOR), 'joinCodes/nobatch123'), { ...code, batchId: 'nope', createdBy: INSTRUCTOR.uid }));
    await assertSucceeds(updateDoc(doc(as(INSTRUCTOR), 'joinCodes/newcode123'), { expiresAt: inDays(60) }));
    await assertFails(updateDoc(doc(as(INSTRUCTOR), 'joinCodes/newcode123'), { batchId: 'old' }));
  });
});

describe('everything else', () => {
  it('is denied by default', async () => {
    await assertFails(setDoc(doc(as(INSTRUCTOR), 'anything/x'), { a: 1 }));
    await assertFails(getDoc(doc(as(STUDENT), 'meta/other')));
  });
});
