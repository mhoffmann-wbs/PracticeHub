import { expect, test } from '@playwright/test';
import { collectionGroup, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { signIn, signUp, uniqueEmail } from './helpers';

test('opening and finishing material shows up in Progress and on the cards', async ({ page }) => {
  await signUp(page, uniqueEmail('reader'), 'Reader');
  await page.goto('./#/progress');
  await expect(page.getByRole('heading', { name: 'Nothing started yet' })).toBeVisible();

  await page.goto('./#/material/exam-prep-apps');
  await expect(page.getByRole('button', { name: 'Mark as done' })).toBeVisible();
  await page.goto('./#/progress');
  const material = page.getByRole('region', { name: 'Material' });
  await expect(material.getByRole('link', { name: 'Exam preparation apps' })).toBeVisible();
  await expect(material.getByText('In progress · 0 %')).toBeVisible();
  await expect(material.getByText('0 of 2 done')).toBeVisible();

  await material.getByRole('link', { name: 'Exam preparation apps' }).click();
  await page.getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByText('Done', { exact: true })).toBeVisible();

  await page.goto('./#/material');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Exam preparation apps' }) });
  await expect(card.getByText('Done')).toBeVisible();

  await page.goto('./#/progress');
  await expect(page.getByRole('region', { name: 'Material' }).getByText('1 of 2 done')).toBeVisible();

  // Undo
  await page.goto('./#/material/exam-prep-apps');
  await page.getByRole('button', { name: 'Mark as not done' }).click();
  await expect(page.getByRole('button', { name: 'Mark as done' })).toBeVisible();
});

test('instructors see each member’s progress on the batch page', async ({ page }) => {
  await signIn(page, SEED.instructor.email, `./#/batches/${SEED.batch.id}`);
  const progress = page.getByRole('region', { name: 'Progress' });
  const row = progress.getByRole('row', { name: new RegExp(`^${SEED.student.name}`) });
  // One column per content type (quizzes first); Ada's progress is on material.
  await expect(row.getByRole('cell', { name: '1 / 2 (+1)' })).toBeVisible();
  await expect(row.getByRole('cell', { name: '14 min' })).toBeVisible();
});

test('progress made offline is saved when the connection returns', async ({ page, context }) => {
  const name = `Offline ${Date.now() % 1e6}`;
  await signUp(page, uniqueEmail('offline'), name, SEED.joinCode);
  await page.goto('./#/material/interactive-apps');
  await expect(page.getByRole('button', { name: 'Mark as done' })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByText('Done', { exact: true })).toBeVisible();
  await context.setOffline(false);

  const uid = await asAdmin(async (db) => (await getDocs(query(collectionGroup(db, 'members'), where('displayName', '==', name)))).docs[0]?.id);
  await expect
    .poll(async () => asAdmin(async (db) => (await getDoc(doc(db, 'progress', uid!, 'items', 'material:interactive-apps'))).data()?.completedAt != null), {
      timeout: 20_000,
    })
    .toBe(true);
});
