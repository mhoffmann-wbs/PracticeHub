import { expect, test } from '@playwright/test';
import { collectionGroup, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { signIn, signUp, uniqueEmail } from './helpers';

test('material is further reading, not progress', async ({ page }) => {
  await signUp(page, uniqueEmail('reader'), 'Reader');
  await page.goto('./#/material/exam-prep-apps');
  await expect(page.getByRole('heading', { name: 'Exam preparation apps', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark as done' })).toHaveCount(0);
  await page.goto('./#/progress');
  await expect(page.getByRole('heading', { name: 'Nothing started yet' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Material' })).toHaveCount(0);
});

test('instructors see each member’s progress on the batch overview', async ({ page }) => {
  await signIn(page, SEED.instructor.email, `./#/batches/${SEED.batch.id}`);
  const matrix = page.getByRole('region', { name: 'Progress per student and item' });
  const row = matrix.getByRole('row', { name: new RegExp(`^${SEED.student.name}`) });
  // Ada finished one warmup (✓) and is half-way through the other; 14 minutes in all.
  await expect(row.getByRole('cell', { name: '✓' })).toBeVisible();
  await expect(row.getByRole('cell', { name: '50 %' })).toBeVisible();
  await expect(row.getByRole('cell', { name: '14 min' })).toBeVisible();
});

test('progress made offline is saved when the connection returns', async ({ page, context }) => {
  // Progress is written at most once per item every 30 s, so the offline answer may wait that long.
  test.setTimeout(90_000);
  const name = `Offline ${Date.now() % 1e6}`;
  await signUp(page, uniqueEmail('offline'), name, SEED.joinCode);
  await page.goto('./#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Question 1 of 22')).toBeVisible();

  // The first answer is checked online (that loads the answer key); the second is given offline.
  for (const option of ['Clustering data into groups', 'Identifying anomalies in the dataset']) await page.getByRole('checkbox', { name: new RegExp(option) }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Question 2 of 22')).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('checkbox', { name: /Market segmentation/ }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
  await context.setOffline(false);

  const uid = await asAdmin(async (db) => (await getDocs(query(collectionGroup(db, 'members'), where('displayName', '==', name)))).docs[0]?.id);
  await expect
    .poll(async () => asAdmin(async (db) => ((await getDoc(doc(db, 'progress', uid!, 'items', 'quiz:uml-clustering'))).data()?.percent ?? 0) >= 9), {
      timeout: 60_000,
    })
    .toBe(true);
});
