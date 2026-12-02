// Test data for the local emulators: `npm run emulators` in one terminal, then
// `npm run emulators:seed`. The end-to-end tests seed the same data before they run.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, Timestamp, writeBatch, type Firestore } from 'firebase/firestore';
import { parseQuiz } from '../src/content/quiz/parse.ts';
import { scoreQuiz } from '../src/content/quiz/scoring.ts';
import { splitQuiz } from '../src/content/quiz/split.ts';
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
  /** A full class for the dashboard: 30 students with progress, no accounts (nobody signs in as them). */
  classBatch: { id: 'ds-2026-11', name: 'DS-2026-11', course: 'data-science', students: 30 },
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
    await setDoc(doc(db, 'batches', SEED.batch.id), { ...batch, name: SEED.batch.name, course: SEED.batch.course, startDate: '2026-09-01', endDate: '2027-03-31', archived: false, allowGuests: true });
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
      batches: [SEED.batch.id],
      name: SEED.student.name,
    });
    await seedClass(db, instructor);
  });
}

/** A small deterministic random generator, so the seeded class is the same every time. */
function random(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 2 ** 32;
    return x / 2 ** 32;
  };
}

const NAMES = ['Ada', 'Ben', 'Cem', 'Dana', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jil', 'Kai', 'Lea', 'Mo', 'Nia', 'Ole', 'Pia', 'Quin', 'Rui', 'Sam', 'Tea', 'Uma', 'Vic', 'Wim', 'Xia', 'Yan', 'Zoe', 'Arno', 'Bea', 'Cleo', 'Dev'];

/**
 * The dashboard class: 30 students with summaries (listing the batch), item documents with
 * details (cards, warmup tasks) and quiz attempts scored like the app does. Some are strong,
 * some weak, some inactive for weeks, two never practised.
 */
async function seedClass(db: Firestore, instructor: string) {
  const { id: batchId, name, course, students } = SEED.classBatch;
  const quizSource = readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8');
  const { item: quiz, key } = splitQuiz(parseQuiz(quizSource, 'uml-clustering.md').quiz!, 'en');
  const rand = random(2026);
  const DAY = 86_400_000;
  const now = Date.now();
  await setDoc(doc(db, 'batches', batchId), { instructorEmails: [], createdAt: Timestamp.now(), createdBy: instructor, name, course, startDate: '2026-11-01', archived: false });

  for (let n = 0; n < students; n++) {
    const uid = `class-student-${String(n + 1).padStart(2, '0')}`;
    const displayName = `${NAMES[n % NAMES.length]} ${String.fromCharCode(65 + (n % 26))}.`;
    const skill = 0.35 + rand() * 0.6;
    // Two never practised, a few stopped weeks ago, the rest were active in the last days.
    const never = n >= students - 2;
    const lastDay = n % 7 === 3 ? 12 + Math.floor(rand() * 10) : Math.floor(rand() * 4);
    const at = (extraDays = 0) => Timestamp.fromMillis(now - (lastDay + extraDays) * DAY - Math.floor(rand() * 8) * 3_600_000);
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), profile(`${uid}@example.org`, displayName));
    batch.set(doc(db, 'batches', batchId, 'members', uid), { uid, displayName, code: SEED.joinCode, joinedAt: Timestamp.fromMillis(now - 30 * DAY) });
    batch.set(doc(db, 'users', uid, 'batches', batchId), { joinedAt: Timestamp.fromMillis(now - 30 * DAY) });

    const items: Record<string, Record<string, unknown>> = {};
    const add = (contentKey: string, type: string, percent: number, timeSpentSec: number, lastActiveAt: Timestamp, details: Record<string, unknown> = {}, score?: { score: number; maxScore: number }) => {
      const completed = percent >= 100;
      items[contentKey] = { type, percent, completed, timeSpentSec, lastActiveAt, ...(score ?? {}) };
      batch.set(doc(db, 'progress', uid, 'items', contentKey), {
        contentKey,
        type,
        openedAt: Timestamp.fromMillis(lastActiveAt.toMillis() - 5 * DAY),
        lastActiveAt,
        completedAt: completed ? lastActiveAt : null,
        percent,
        timeSpentSec,
        details,
        ...(score ?? {}),
      });
    };

    if (!never) {
      add('material:interactive-apps', 'material', 100, 300 + Math.floor(rand() * 600), at(3));
      if (rand() < 0.6) add('material:exam-prep-apps', 'material', rand() < 0.5 ? 100 : 40, 120 + Math.floor(rand() * 300), at(2));

      // The quiz: each question right with the student's skill; scored with the app's own scoring.
      const answers: Record<string, string | string[]> = {};
      for (const q of quiz.questions) {
        if (q.type !== 'single' && q.type !== 'multi') continue;
        const right = q.options.filter((o) => key.questions[q.id]?.correct?.includes(o.id)).map((o) => o.id);
        const wrong = q.options.map((o) => o.id).filter((id) => !right.includes(id));
        const correct = rand() < skill;
        // A wrong answer drops one right option and, where there is one, picks a wrong one.
        const mistake = [...right.slice(1), ...wrong.slice(0, 1)];
        answers[q.id] = q.type === 'single' ? (correct || !wrong.length ? right[0]! : wrong[Math.floor(rand() * wrong.length)]!) : correct ? right : mistake;
      }
      const result = scoreQuiz(quiz, key, answers);
      const submitted = at(1);
      batch.set(doc(db, 'attempts', `seed-${uid}-uml`), {
        uid,
        contentKey: quiz.key,
        title: quiz.title,
        mode: 'self',
        startedAt: Timestamp.fromMillis(submitted.toMillis() - 600_000),
        submittedAt: submitted,
        answers,
        results: Object.fromEntries(Object.entries(result.results).map(([qid, r]) => [qid, { ...(r.correct !== undefined ? { correct: r.correct } : {}), points: r.points, maxPoints: r.maxPoints, answered: r.answered, scorable: r.scorable }])),
        points: result.points,
        maxPoints: result.maxPoints,
        percent: result.percent,
        answered: result.answered,
        answerable: result.answerable,
      });
      add(quiz.key, 'quiz', 100, 600, submitted, {}, { score: result.points, maxScore: result.maxPoints });

      // Flashcards: cards reviewed, some forgotten; strong students learned them.
      const cards = ['c-wh01', 'c-lk01', 'c-hv01', 'c-ct01'];
      const states: Record<string, unknown> = {};
      for (const [i, card] of cards.entries()) {
        if (rand() > 0.3 + skill / 2) continue;
        const lapses = card === 'c-hv01' ? Math.floor((1 - skill) * 4) : Math.floor(rand() * (1 - skill) * 2);
        const stability = skill > 0.7 ? 30 : 4;
        states[card] = { v: { due: now + (i % 2 ? -DAY : 3 * DAY), s: stability, d: 5, sd: stability, ls: 0, r: 3 + lapses, l: lapses, st: 2, lr: now - 2 * DAY, f: now - 10 * DAY }, u: now - 2 * DAY };
      }
      const learned = Object.values(states).filter((st) => (st as { v: { s: number } }).v.s > 21).length;
      if (Object.keys(states).length) add('cards:sql-basics', 'cards', Math.round((learned / cards.length) * 100), 200 + Math.floor(rand() * 400), at(0), states);

      // Warmups: tasks solved after a few checks; weaker students look at solutions.
      const tasks: Record<string, unknown> = {};
      for (const task of ['t-wm01', 't-cp01']) {
        const solved = rand() < skill;
        tasks[task] = { solved, attempts: 1 + Math.floor(rand() * 4 * (1 - skill)) + (solved ? 0 : 1), viewed: !solved && rand() < 0.6, u: now };
      }
      const solvedTasks = Object.values(tasks).filter((x) => (x as { solved: boolean }).solved).length;
      if (rand() < 0.85) add('warmup:sql-basics-warmup', 'warmup', Math.round((solvedTasks / 3) * 100), 400 + Math.floor(rand() * 900), at(0), tasks);
    }

    const times = Object.values(items).map((i) => i.timeSpentSec as number);
    const newest = Object.values(items).reduce<Timestamp | undefined>((a, i) => (!a || (i.lastActiveAt as Timestamp).toMillis() > a.toMillis() ? (i.lastActiveAt as Timestamp) : a), undefined);
    batch.set(doc(db, 'summaries', uid), {
      items,
      lastActiveAt: newest ?? Timestamp.fromMillis(now - 30 * DAY),
      totalTimeSec: times.reduce((a, b) => a + b, 0),
      batches: [batchId],
      name: displayName,
    });
    await batch.commit();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await seed();
  console.log(`Seeded the emulators. Password for every account: ${SEED.password}`);
  for (const who of [SEED.instructor, SEED.student, SEED.loneStudent, SEED.otherStudent]) console.log(`  ${who.name}: ${who.email}`);
  console.log(`Batch password for ${SEED.batch.name}: ${SEED.joinCode}`);
  await env?.cleanup();
}
