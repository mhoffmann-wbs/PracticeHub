// Test data for the local emulators: `npm run emulators` in one terminal, then
// `npm run emulators:seed`. The end-to-end tests seed the same data before they run.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp, type Firestore } from 'firebase/firestore';
import { EMULATOR_PROJECT_ID } from '../src/data/emulator.ts';

const AUTH = 'http://127.0.0.1:9099';
const FIRESTORE = { host: '127.0.0.1', port: 8080 };

export const SEED = {
  password: 'practice-hub-2026',
  // Linked to a GitHub identity whose id is in TEST_INSTRUCTOR_GITHUB_IDS (scripts/rules.ts).
  instructor: { email: 'instructor@practicehub.test', name: 'Ines Instructor', githubId: '1001', githubName: 'ines-teaches' },
  student: { email: 'ada@example.org', name: 'Ada' },
  loneStudent: { email: 'bob@example.org', name: 'Bob' },
  /** In the second batch, to check what one batch sees and the other doesn't. */
  otherStudent: { email: 'cleo@example.org', name: 'Cleo' },
  batch: { id: 'ds-2026-09', name: 'DS-2026-09', course: 'data-science' },
  otherBatch: { id: 'da-2026-10', name: 'DA-2026-10', course: 'data-analytics' },
  archivedBatch: { id: 'old-2025', name: 'DA-2025-03', course: 'data-analytics' },
  joinCode: 'practice2026',
  progress: { done: 'material:interactive-apps', started: 'material:exam-prep-apps' },
  archivedCode: 'oldbatch2025',
  /** A hidden quiz in the test content (tests/fixtures/content/quizzes/sql-checkpoint.md). */
  hiddenQuiz: { id: 'sql-checkpoint', title: 'SQL checkpoint' },
} as const;

async function call(path: string, body?: unknown, method = 'POST') {
  const res = await fetch(`${AUTH}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json() as Promise<Record<string, unknown>>;
}

/** Creates an Auth emulator account (verified unless told otherwise); returns its uid. */
export async function createAccount(email: string, displayName: string, verified = true): Promise<string> {
  const created = await call(`/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, { email, password: SEED.password, displayName });
  const uid = String(created.localId);
  if (verified) await call(`/identitytoolkit.googleapis.com/v1/projects/${EMULATOR_PROJECT_ID}/accounts:update`, { localId: uid, emailVerified: true });
  return uid;
}

/** Links a (fake) GitHub account to an Auth emulator account, as "Connect GitHub" does. */
export async function linkGitHub(uid: string, githubId: string, githubName: string) {
  await call(`/identitytoolkit.googleapis.com/v1/projects/${EMULATOR_PROJECT_ID}/accounts:update`, {
    localId: uid,
    linkProviderUserInfo: { providerId: 'github.com', rawId: githubId, displayName: githubName },
  });
}

let env: RulesTestEnvironment | undefined;

/** Reads and writes Firestore with the rules switched off (seeding and checks in tests). */
export async function asAdmin<T>(fn: (db: Firestore) => Promise<T>): Promise<T> {
  env ??= await initializeTestEnvironment({ projectId: EMULATOR_PROJECT_ID, firestore: FIRESTORE });
  let result: T | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    result = await fn(ctx.firestore() as unknown as Firestore);
  });
  return result as T;
}

const profile = (email: string, displayName: string) => ({ displayName, email, locale: 'en', hideFromLeaderboards: false, createdAt: Timestamp.now() });

export async function seed() {
  await fetch(`${AUTH}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/accounts`, { method: 'DELETE' });
  await fetch(`http://${FIRESTORE.host}:${FIRESTORE.port}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents`, { method: 'DELETE' });

  const instructor = await createAccount(SEED.instructor.email, SEED.instructor.name);
  await linkGitHub(instructor, SEED.instructor.githubId, SEED.instructor.githubName);
  const student = await createAccount(SEED.student.email, SEED.student.name);
  const lone = await createAccount(SEED.loneStudent.email, SEED.loneStudent.name);
  const other = await createAccount(SEED.otherStudent.email, SEED.otherStudent.name);
  const inDays = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000);

  await asAdmin(async (db) => {
    await setDoc(doc(db, 'users', instructor), profile(SEED.instructor.email, SEED.instructor.name));
    await setDoc(doc(db, 'users', student), profile(SEED.student.email, SEED.student.name));
    await setDoc(doc(db, 'users', lone), profile(SEED.loneStudent.email, SEED.loneStudent.name));
    await setDoc(doc(db, 'users', other), profile(SEED.otherStudent.email, SEED.otherStudent.name));
    const batch = { instructorEmails: [], createdAt: Timestamp.now(), createdBy: instructor };
    await setDoc(doc(db, 'batches', SEED.batch.id), { ...batch, name: SEED.batch.name, course: SEED.batch.course, startDate: '2026-09-01', endDate: '2027-03-31', archived: false });
    await setDoc(doc(db, 'batches', SEED.archivedBatch.id), { ...batch, name: SEED.archivedBatch.name, course: SEED.archivedBatch.course, archived: true });
    await setDoc(doc(db, 'joinCodes', SEED.joinCode), { batchId: SEED.batch.id, expiresAt: inDays(365), createdBy: instructor, createdAt: Timestamp.now() });
    await setDoc(doc(db, 'joinCodes', SEED.archivedCode), { batchId: SEED.archivedBatch.id, expiresAt: inDays(365), createdBy: instructor, createdAt: Timestamp.now() });
    await setDoc(doc(db, 'batches', SEED.batch.id, 'members', student), { uid: student, displayName: SEED.student.name, code: SEED.joinCode, joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'users', student, 'batches', SEED.batch.id), { joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'batches', SEED.otherBatch.id), { ...batch, name: SEED.otherBatch.name, course: SEED.otherBatch.course, archived: false });
    await setDoc(doc(db, 'batches', SEED.otherBatch.id, 'members', other), { uid: other, displayName: SEED.otherStudent.name, code: SEED.joinCode, joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'users', other, 'batches', SEED.otherBatch.id), { joinedAt: Timestamp.now() });

    // Ada finished one material page and is half-way through the other.
    const now = Timestamp.now();
    const item = (key: string, percent: number, completed: boolean, timeSpentSec: number) => ({
      contentKey: key,
      type: 'material',
      openedAt: now,
      lastActiveAt: now,
      completedAt: completed ? now : null,
      percent,
      timeSpentSec,
      details: {},
    });
    await setDoc(doc(db, 'progress', student, 'items', SEED.progress.done), item(SEED.progress.done, 100, true, 600));
    await setDoc(doc(db, 'progress', student, 'items', SEED.progress.started), item(SEED.progress.started, 50, false, 240));
    await setDoc(doc(db, 'summaries', student), {
      items: {
        [SEED.progress.done]: { type: 'material', percent: 100, completed: true, timeSpentSec: 600, lastActiveAt: now },
        [SEED.progress.started]: { type: 'material', percent: 50, completed: false, timeSpentSec: 240, lastActiveAt: now },
      },
      lastActiveAt: now,
      totalTimeSec: 840,
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await seed();
  console.log(`Seeded the emulators. Password for every account: ${SEED.password}`);
  for (const who of [SEED.instructor, SEED.student, SEED.loneStudent, SEED.otherStudent]) console.log(`  ${who.name}: ${who.email}`);
  console.log(`Batch password for ${SEED.batch.name}: ${SEED.joinCode}`);
  await env?.cleanup();
}
