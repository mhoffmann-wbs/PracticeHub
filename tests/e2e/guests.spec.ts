import { expect, test, type Page } from '@playwright/test';
import { collection, doc, getDoc, getDocs, setDoc, Timestamp } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { newBatch, signIn } from './helpers';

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
  guest.once('dialog', (dialog) => void dialog.accept());
  await guest.getByRole('button', { name: 'Submit' }).click();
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
  guest.once('dialog', (dialog) => void dialog.accept());
  await guest.getByRole('menuitem', { name: 'Leave guest access' }).click();
  await expect(guest.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect.poll(() => asAdmin(async (db) => (await getDocs(collection(db, 'batches', batch.id, 'guests'))).size)).toBe(0);
  expect(await guest.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)), uid)).toEqual([]);
  await guest.close();
});
