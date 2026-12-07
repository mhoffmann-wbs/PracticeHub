import { expect, test, type Browser } from '@playwright/test';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { expectNoOverflow, signIn, signUp, uniqueEmail } from './helpers';

// Desktop and phone runs share the emulators, so every test makes its own batches.
async function newBatch(label: string) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  const batch = { id: `e2e-${label}-${stamp}`, name: `${label}-${stamp}`, code: `code${stamp}` };
  await asAdmin(async (db) => {
    await setDoc(doc(db, 'batches', batch.id), { name: batch.name, course: 'data-analytics', instructorEmails: [], archived: false, createdAt: Timestamp.now(), createdBy: 'e2e' });
    await setDoc(doc(db, 'joinCodes', batch.code), { batchId: batch.id, expiresAt: Timestamp.fromMillis(Date.now() + 86_400_000), createdBy: 'e2e', createdAt: Timestamp.now() });
  });
  return batch;
}

async function studentIn(browser: Browser, code: string, name: string) {
  const page = await browser.newPage();
  await signUp(page, uniqueEmail(name.toLowerCase().replace(/\W+/g, '-')), name, code);
  return page;
}

const QUIZ = SEED.hiddenQuiz;

test('a hidden quiz is invisible until shared, then visible to that batch only', async ({ page, browser }) => {
  const shared = await newBatch('Share');
  const other = await newBatch('Other');
  const ada = await studentIn(browser, shared.code, 'Ada');
  const cleo = await studentIn(browser, other.code, 'Cleo');

  await ada.goto('./#/quizzes');
  await expect(ada.getByRole('link', { name: 'Unsupervised learning and clustering' })).toBeVisible();
  await expect(ada.getByRole('link', { name: QUIZ.title })).toHaveCount(0);
  await ada.goto(`./#/quizzes/${QUIZ.id}`);
  await expect(ada.getByRole('heading', { name: 'Not shared with you', level: 1 })).toBeVisible();

  // The instructor sees the hidden quiz and shares it with one batch.
  await signIn(page, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  const sharing = page.getByRole('group', { name: 'Sharing with batches' });
  await expect(sharing.getByText('Hidden')).toBeVisible();
  await sharing.getByRole('button', { name: 'Share with batch…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share with batches' });
  await dialog.getByRole('checkbox', { name: shared.name }).check();
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(sharing.getByRole('link', { name: new RegExp(shared.name) })).toBeVisible();

  // Now the batch sees it: on Home, in the library and at its link.
  await ada.goto('./#/');
  const assigned = ada.getByRole('region', { name: 'New for you' });
  await expect(assigned.getByRole('link', { name: QUIZ.title })).toBeVisible();
  await expect(assigned.getByText('Shared with your batch')).toBeVisible();
  await ada.goto('./#/quizzes');
  await expect(ada.getByRole('main').getByRole('link', { name: QUIZ.title }).first()).toBeVisible();
  await ada.goto(`./#/quizzes/${QUIZ.id}`);
  await expect(ada.getByRole('heading', { name: QUIZ.title, level: 1 })).toBeVisible();

  // The other batch still doesn't.
  await cleo.goto('./#/quizzes');
  await expect(cleo.getByRole('link', { name: 'Unsupervised learning and clustering' })).toBeVisible();
  await expect(cleo.getByRole('link', { name: QUIZ.title })).toHaveCount(0);
  await cleo.goto(`./#/quizzes/${QUIZ.id}`);
  await expect(cleo.getByRole('heading', { name: 'Not shared with you', level: 1 })).toBeVisible();

  await ada.close();
  await cleo.close();
});

test('instructors see who sees what and share several hidden items with a batch at once', async ({ page, browser }) => {
  const batch = await newBatch('Bulk');
  await signIn(page, SEED.instructor.email, './#/quizzes');
  const main = page.getByRole('main');
  const who = main.getByLabel('Who sees it');

  await who.selectOption({ label: 'Hidden' });
  await expect(main.getByRole('link', { name: QUIZ.title })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Unsupervised learning and clustering' })).toHaveCount(0);

  // A batch: what it sees, then a checklist of what it doesn't see yet.
  await who.selectOption({ label: batch.name });
  await expect(main.getByRole('link', { name: 'Unsupervised learning and clustering' })).toBeVisible();
  await expect(main.getByRole('link', { name: QUIZ.title })).toHaveCount(0);
  const rest = main.getByRole('region', { name: `Not shared with ${batch.name} yet` });
  await rest.getByRole('checkbox', { name: new RegExp(QUIZ.title) }).check();
  // Long batch names wrap: no sideways scrolling on phones.
  await expectNoOverflow(page);
  await rest.getByRole('button', { name: 'Share 1 item' }).click();
  await expect(main.getByRole('link', { name: QUIZ.title })).toBeVisible();
  await expect(rest.getByRole('checkbox', { name: new RegExp(QUIZ.title) })).toHaveCount(0);

  const ada = await studentIn(browser, batch.code, 'Ada');
  await ada.goto('./#/quizzes');
  await expect(ada.getByRole('main').getByRole('link', { name: QUIZ.title }).first()).toBeVisible();
  await expect(ada.getByLabel('Who sees it')).toHaveCount(0);
  await ada.close();
});

test('a timed quiz: one attempt inside the window, results re-scored for the instructor', async ({ page, browser }) => {
  const batch = await newBatch('Timed');
  const assignmentId = `timed-${Date.now()}`;
  await asAdmin(async (db) => {
    await setDoc(doc(db, 'batches', batch.id, 'assignments', assignmentId), {
      contentKey: `quiz:${QUIZ.id}`,
      kind: 'timed',
      dueAt: null,
      opensAt: Timestamp.fromMillis(Date.now() - 60_000),
      closesAt: Timestamp.fromMillis(Date.now() + 30 * 60_000),
      durationMin: 20,
      releaseResults: 'afterClose',
      released: false,
      singleAttempt: true,
      createdBy: 'e2e',
      createdAt: Timestamp.now(),
    });
    // Someone who has left the batch since, whose browser claimed full points for no answers.
    await setDoc(doc(db, 'attempts', `${assignmentId}_former`), {
      uid: 'former',
      contentKey: `quiz:${QUIZ.id}`,
      title: QUIZ.title,
      mode: 'timed',
      batchId: batch.id,
      assignmentId,
      startedAt: Timestamp.fromMillis(Date.now() - 30_000),
      submittedAt: Timestamp.now(),
      answers: {},
      results: {},
      points: 3,
      maxPoints: 3,
      percent: 100,
      answered: 0,
      answerable: 3,
    });
  });
  const name = `Tim ${Date.now() % 1e6}`;
  const student = await studentIn(browser, batch.code, name);

  await student.goto('./#/');
  const assigned = student.getByRole('region', { name: 'Due' });
  await expect(assigned.getByText(/Timed quiz · open until/)).toBeVisible();
  await assigned.getByRole('link', { name: QUIZ.title }).click();
  await expect(student.getByRole('heading', { name: `Timed quiz for ${batch.name}` })).toBeVisible();
  // Shared in English, taken in German (step 38): the German version is shared too and counts the same.
  await student.getByRole('link', { name: 'Also in German' }).click();
  await expect(student.getByRole('heading', { name: 'SQL-Checkpoint', level: 1 })).toBeVisible();
  await expect(student.getByRole('heading', { name: `Timed quiz for ${batch.name}` })).toBeVisible();
  await student.getByRole('button', { name: 'Start the timed quiz' }).click();

  await expect(student.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
  await student.getByRole('radio', { name: 'WHERE-Klausel', exact: true }).check();
  await student.getByRole('button', { name: 'Next' }).click();
  await student.getByRole('button', { name: 'Skip' }).click();
  await student.getByRole('button', { name: 'Submit' }).click();
  await student.getByRole('dialog').getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(student.getByText('Submitted.')).toBeVisible();
  await expect(student.getByText(/Your results appear after/)).toBeVisible();

  // One attempt only; the score stays hidden until the quiz closes.
  await student.reload();
  await expect(student.getByText('You have submitted your attempt.')).toBeVisible();
  await expect(student.getByRole('button', { name: 'Start the timed quiz' })).toHaveCount(0);
  await expect(student.getByRole('region', { name: 'Your submissions' }).getByText('Results pending')).toBeVisible();
  await student.close();

  // The instructor's view scores every attempt again from the stored answers.
  await signIn(page, SEED.instructor.email, `./#/batches/${batch.id}/assignments/${assignmentId}`);
  await expect(page.getByRole('heading', { name: `Results: ${QUIZ.title}`, level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText('1 / 3 (33 %)');
  await expect(page.getByRole('row', { name: /Former member/ })).toContainText('0 / 3 (0 %) · corrected');
  await page.getByRole('button', { name: 'Publish results' }).click();
  await expect(page.getByText(/^Published /)).toBeVisible();
});
