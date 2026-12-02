import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { signIn } from './helpers';

// The instructor dashboard on the seeded class of 30 (scripts/emulatorSeed.ts, seedClass).

const BATCH = SEED.classBatch;

test('an instructor follows a class of 30: overview, students, items, weak topics, CSV', async ({ page }) => {
  await signIn(page, SEED.instructor.email, `./#/batches/${BATCH.id}`);
  await expect(page.getByRole('heading', { name: BATCH.name, level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: '30 students' })).toBeVisible();

  // The overview costs one read per student plus the member count.
  const reads = Number((await page.getByText(/^Loaded from \d+ documents/).textContent())!.match(/\d+/)![0]);
  expect(reads).toBeLessThanOrEqual(35);

  const matrix = page.getByRole('region', { name: 'Progress per student and item' });
  await expect(matrix.getByRole('row')).toHaveCount(2 + 30 + 1);
  await expect(matrix.getByRole('columnheader', { name: 'Unsupervised learning and clustering' })).toBeVisible();

  // Filters: only quizzes; sorted by score, the best first.
  await page.getByLabel('Type').selectOption({ label: 'Quiz' });
  await expect(matrix.getByRole('columnheader', { name: 'Interactive learning apps' })).toHaveCount(0);
  await page.getByLabel('Sort by').selectOption('score');
  const firstScore = await matrix.getByRole('row').nth(2).getByRole('cell').nth(1).textContent();
  const lastScored = await matrix.getByRole('row').nth(29).getByRole('cell').nth(1).textContent();
  expect(parseFloat(firstScore!)).toBeGreaterThanOrEqual(parseFloat(lastScored!));

  // Inactive students: the two who never practised come first.
  const inactive = page.locator('section', { has: page.getByRole('heading', { name: 'Inactive students' }) });
  await expect(inactive.getByText('never practised')).toHaveCount(2);

  // CSV: UTF-8 with BOM, semicolons for German Excel.
  await page.getByLabel('CSV format').first().selectOption(';');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).first().click()]);
  const csv = readFileSync((await download.path())!, 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv.split('\r\n')[0]).toMatch(/^\uFEFFDisplay name;Guest;Completion;Done;Score;Minutes;Last active;Streak;Quiz: Unsupervised learning and clustering \(%\)/);
  expect(csv.split('\r\n')).toHaveLength(31);

  // An item across the batch: per-question results.
  await page.getByLabel('Type').selectOption('');
  await matrix.getByRole('link', { name: 'Unsupervised learning and clustering' }).click();
  await expect(page.getByRole('heading', { name: 'Unsupervised learning and clustering', level: 1 })).toBeVisible();
  await expect(page.getByText(/^28 of 30 students attempted it/)).toBeVisible();
  await expect(page.getByText('What kind of algorithm is KMeans?')).toBeVisible();
  await expect(page.getByText('28 of 30 students opened it')).toBeVisible();

  // A student: attempts, details per item, timeline.
  await page.getByRole('link', { name: 'Ada A.' }).click();
  await expect(page.getByRole('heading', { name: 'Ada A.', level: 1 })).toBeVisible();
  await expect(page.getByText('class-student-01@example.org')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quiz attempts (1)' })).toBeVisible();
  await expect(page.getByText(/tasks solved · \d+ checks/).or(page.getByText(/cards learned/)).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible();

  // Weak topics for the batch, then by question.
  await page.getByRole('link', { name: BATCH.name }).click();
  await page.getByRole('link', { name: 'Weak topics' }).click();
  const topics = page.locator('section', { has: page.getByRole('heading', { name: 'Weak topics', level: 2 }) });
  await expect(topics.getByRole('link', { name: 'Clustering' })).toBeVisible();
  await topics.getByRole('button', { name: 'Use question-level results' }).click();
  await expect(topics.getByText('Question-level results from 28 quiz attempts.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Topics × students' }).getByRole('row')).toHaveCount(31);

  // Managing members moved to its own tab.
  await page.getByRole('link', { name: 'Members & passwords' }).click();
  await expect(page.getByRole('heading', { name: 'Batch passwords' })).toBeVisible();
});
