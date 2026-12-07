import { expect, test, type Browser, type Page } from '@playwright/test';
import { collection, doc, getDoc, getDocs, query, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { newBatch, signIn, signUp, uniqueEmail } from './helpers';

// Guests (step 17): joining a batch with its password and an alias, without an account.
const QUIZ = SEED.hiddenQuiz;

async function joinAsGuest(page: Page, code: string, alias: string) {
  await page.goto('./#/account/signin');
  await page.getByRole('link', { name: 'Join as a guest' }).click();
  await page.getByLabel('Batch password').fill(code);
  await page.getByLabel('Your alias').fill(alias);
  await page.getByRole('button', { name: 'Join', exact: true }).click();
}

test('a guest joins once guests are allowed, takes a timed quiz, and leaves', async ({ page, browser }) => {
  const batch = await newBatch('guests');
  const assignmentId = `timed-${Date.now()}`;
  await asAdmin((db) =>
    setDoc(doc(db, 'batches', batch.id, 'assignments', assignmentId), {
      contentKey: `quiz:${QUIZ.id}`,
      kind: 'timed',
      dueAt: null,
      opensAt: Timestamp.fromMillis(Date.now() - 60_000),
      closesAt: Timestamp.fromMillis(Date.now() + 30 * 60_000),
      durationMin: null,
      releaseResults: 'immediately',
      released: false,
      singleAttempt: false,
      createdBy: 'e2e',
      createdAt: Timestamp.now(),
    }),
  );
  const alias = `Owl ${Date.now() % 1e6}`;

  // Guests are off by default.
  const guest = await browser.newPage();
  await joinAsGuest(guest, batch.code, alias);
  await expect(guest.getByText("This batch doesn't take guests")).toBeVisible();

  await signIn(page, SEED.instructor.email, `./#/batches/${batch.id}/manage`);
  // The box follows the batch document, so it turns on once the write is through.
  await page.getByRole('checkbox', { name: 'Allow guests' }).click();
  await expect(page.getByRole('checkbox', { name: 'Allow guests' })).toBeChecked();

  await guest.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(guest.getByRole('button', { name: `Account menu for ${alias}` })).toBeVisible();

  // Another guest can't take the same alias (in any case).
  const other = await browser.newPage();
  await joinAsGuest(other, batch.code, alias.toUpperCase());
  await expect(other.getByText('already uses this alias')).toBeVisible();
  await other.close();

  // The batch's timed quiz is there for the guest.
  await guest.goto('./#/');
  await guest.getByRole('region', { name: 'Due' }).getByRole('link', { name: QUIZ.title }).click();
  await guest.getByRole('button', { name: 'Start the timed quiz' }).click();
  await guest.getByRole('radio', { name: 'WHERE', exact: true }).check();
  await guest.getByRole('button', { name: 'Next' }).click();
  await guest.getByRole('button', { name: 'Skip' }).click();
  await guest.getByRole('button', { name: 'Submit' }).click();
  await guest.getByRole('dialog').getByRole('button', { name: 'Submit', exact: true }).click();
  // Results are released at once: the guest sees the score.
  await expect(guest.getByText('1 of 3 points')).toBeVisible();

  // Practice is kept in the browser, never in Firestore.
  const uid = await asAdmin(async (db) => (await getDocs(collection(db, 'batches', batch.id, 'guests'))).docs[0]!.id);
  await expect.poll(() => guest.evaluate((id) => localStorage.getItem(`ph.guestSummary.${id}`), uid)).toContain(`quiz:${QUIZ.id}`);
  expect(await asAdmin(async (db) => (await getDoc(doc(db, 'summaries', uid))).exists())).toBe(false);
  expect(await asAdmin(async (db) => (await getDocs(collection(db, 'progress', uid, 'items'))).size)).toBe(0);

  // The instructor sees the guest, marked, in the members and the results.
  await page.reload();
  const member = page.getByRole('row', { name: new RegExp(alias) });
  await expect(member.getByText('Guest', { exact: true })).toBeVisible();
  await page.goto(`./#/batches/${batch.id}`);
  await expect(page.getByRole('row', { name: new RegExp(alias) })).toContainText('practice is kept in their browser only');
  await page.goto(`./#/batches/${batch.id}/assignments/${assignmentId}`);
  const result = page.getByRole('row', { name: new RegExp(alias) });
  await expect(result).toContainText('1 / 3 (33 %)');
  await expect(result.getByText('Guest', { exact: true })).toBeVisible();

  // Leaving deletes the guest's data.
  await guest.getByRole('button', { name: `Account menu for ${alias}` }).click();
  await guest.getByRole('menuitem', { name: 'Leave guest access' }).click();
  await guest.getByRole('dialog').getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(guest.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect.poll(() => asAdmin(async (db) => (await getDocs(collection(db, 'batches', batch.id, 'guests'))).size)).toBe(0);
  expect(await guest.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)), uid)).toEqual([]);
  await guest.close();
});

// ---- Guest to account (step 18) ----

/** A batch that takes guests, with the hidden quiz shared; returns it and a guest who took the quiz (1 of 3 points). */
async function guestWithProgress(browser: Browser) {
  const batch = await newBatch('upgrade');
  await asAdmin(async (db) => {
    await updateDoc(doc(db, 'batches', batch.id), { allowGuests: true });
    await setDoc(doc(db, 'batches', batch.id, 'assignments', `share-${Date.now()}`), { contentKey: `quiz:${QUIZ.id}`, kind: 'share', dueAt: null, createdBy: 'e2e', createdAt: Timestamp.now() });
  });
  const alias = `Lark ${Date.now() % 1e6}`;
  const guest = await browser.newPage();
  await joinAsGuest(guest, batch.code, alias);
  await expect(guest.getByRole('button', { name: `Account menu for ${alias}` })).toBeVisible();
  await guest.goto(`./#/quizzes/${QUIZ.id}`);
  await guest.getByLabel(/At the end/).check();
  await guest.getByRole('button', { name: 'Start' }).click();
  await guest.getByRole('radio', { name: 'WHERE', exact: true }).check();
  await guest.getByRole('button', { name: 'Next' }).click();
  await guest.getByRole('button', { name: 'Skip' }).click();
  await guest.getByRole('button', { name: 'Submit' }).click();
  await guest.getByRole('dialog').getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(guest.getByText('1 of 3 points')).toBeVisible();
  const uid = await asAdmin(async (db) => (await getDocs(collection(db, 'batches', batch.id, 'guests'))).docs[0]!.id);
  return { batch, alias, guest, uid };
}

async function openUpgrade(guest: Page, alias: string, email: string) {
  await guest.getByRole('button', { name: `Account menu for ${alias}` }).click();
  await guest.getByRole('menuitem', { name: 'Create an account' }).click();
  await expect(guest.getByLabel('Display name')).toHaveValue(alias);
  await guest.getByLabel('Email').fill(email);
  await guest.getByLabel('Password', { exact: true }).fill(SEED.password);
  await guest.getByRole('checkbox').check();
  await guest.getByRole('button', { name: 'Create account' }).click();
}

const movedOver = async (uid: string, batchId: string) =>
  asAdmin(async (db) => ({
    member: (await getDoc(doc(db, 'batches', batchId, 'members', uid))).exists(),
    guests: (await getDocs(collection(db, 'batches', batchId, 'guests'))).size,
    item: ((await getDoc(doc(db, 'summaries', uid))).data()?.items as Record<string, unknown> | undefined)?.[`quiz:${QUIZ.id}`],
    attempts: (await getDocs(query(collection(db, 'attempts'), where('uid', '==', uid), where('mode', '==', 'self')))).size,
  }));

test('a guest creates an account and keeps their progress, batch and uid', async ({ browser }) => {
  const { batch, alias, guest, uid } = await guestWithProgress(browser);
  await openUpgrade(guest, alias, uniqueEmail('upgrade'));
  await expect(guest.getByText('Your account is set up')).toBeVisible();

  await expect.poll(() => movedOver(uid, batch.id)).toMatchObject({ member: true, guests: 0, item: { completed: true, score: 1, maxScore: 3 }, attempts: 1 });
  expect(await guest.evaluate((id) => Object.keys(localStorage).filter((k) => k.startsWith('ph.guest') && k.includes(id)), uid)).toEqual([]);
  // An ordinary account now: profile instead of guest access, the quiz in the history.
  await guest.getByRole('button', { name: `Account menu for ${alias}` }).click();
  await expect(guest.getByRole('menuitem', { name: 'Profile' })).toBeVisible();
  await expect(guest.getByRole('menuitem', { name: 'Leave guest access' })).toHaveCount(0);
  await guest.keyboard.press('Escape');
  await guest.goto('./#/quizzes?tab=history');
  await expect(guest.getByRole('link', { name: QUIZ.title })).toBeVisible();
  await guest.close();
});

test('a guest with an existing account signs in to it and moves their progress there', async ({ browser }) => {
  const email = uniqueEmail('existing');
  const name = `Kim ${Date.now() % 1e6}`;
  const owner = await browser.newPage();
  await signUp(owner, email, name);
  await owner.close();
  const accountUid = await asAdmin(async (db) => (await getDocs(query(collection(db, 'users'), where('email', '==', email)))).docs[0]!.id);

  const { batch, alias, guest } = await guestWithProgress(browser);
  await openUpgrade(guest, alias, email);
  await expect(guest.getByRole('heading', { name: 'You already have an account' })).toBeVisible();
  await guest.getByRole('button', { name: 'Sign in and move my progress' }).click();
  await expect(guest.getByRole('button', { name: `Account menu for ${name}` })).toBeVisible();
  await expect(guest.getByText('Your progress moved to your account')).toBeVisible();

  await expect.poll(() => movedOver(accountUid, batch.id)).toMatchObject({ member: true, guests: 0, item: { completed: true }, attempts: 1 });
  await guest.close();
});
