import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn, signUp, uniqueEmail } from './helpers';

/**
 * Replaces the code in a task's editor. The text goes in as one input: typed key by key, CodeMirror's
 * Android input handling (phone project) sometimes drops keys. Escape closes the completions.
 */
async function write(page: Page, task: number, code: string) {
  const editor = page.getByRole('textbox', { name: `Your SQL for task ${task}` });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
  await page.keyboard.press('Escape');
  await expect(editor).toHaveText(code);
}

const task = (page: Page, title: string) => page.getByRole('region', { name: title });

test('a student runs and checks SQL in the browser, and progress survives a reload', async ({ page }) => {
  await signUp(page, uniqueEmail('warmup'), 'Wanda');
  await page.goto('./#/warmups');
  await page.getByRole('link', { name: 'SQL basics warmup' }).click();
  await expect(page.getByRole('heading', { name: 'SQL basics warmup', level: 1 })).toBeVisible();

  // The dataset loads; its tables can be browsed.
  await page.getByText('5 tables and views: columns and a preview').click();
  await expect(page.getByText('product_prices', { exact: true })).toBeVisible();

  // Errors come with a hint; results show as a table.
  const first = task(page, 'Works per museum');
  await write(page, 1, 'SELECT * FROM work');
  await first.getByRole('button', { name: 'Run' }).click();
  await expect(first.getByText('no such table: work')).toBeVisible();
  await expect(first.getByText(/Check the table name/)).toBeVisible();

  // A wrong answer shows what differs; the right one is accepted.
  await write(page, 1, 'SELECT m.name, COUNT(*) FROM museums m JOIN works USING(museum_id) WHERE style = \'Baroque\' GROUP BY museum_id');
  await first.getByRole('button', { name: 'Check' }).click();
  await expect(first.getByText('The solution returns 3 rows, yours 1.')).toBeVisible();
  await write(page, 1, 'SELECT m.name, COUNT(w.work_id) FROM museums AS m JOIN works AS w ON w.museum_id = m.museum_id GROUP BY m.name');
  await first.getByRole('button', { name: 'Run' }).click();
  await expect(first.getByRole('region', { name: 'Result of task 1' }).getByRole('row')).toHaveCount(4);
  await first.getByRole('button', { name: 'Check' }).click();
  await expect(first.getByText('Correct: same result as the reference solution.')).toBeVisible();
  await expect(first.getByText('Solved')).toBeVisible();

  // The setup's temporary table is there for task 2; MySQL's CREATE … AS (…) works too.
  const second = task(page, 'Cheap prints');
  await write(page, 2, 'SELECT COUNT(DISTINCT work_id) FROM cheap');
  await second.getByRole('button', { name: 'Check' }).click();
  await expect(second.getByText('Correct: same result as the reference solution.')).toBeVisible();

  // Task 3 has no check: the student marks it done.
  await task(page, 'Explore').getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByText('3 of 3 tasks solved')).toBeVisible();

  await page.reload();
  await expect(page.getByText('3 of 3 tasks solved')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your SQL for task 1' })).toContainText('GROUP BY m.name');

  // Showing a solution before trying asks first.
  page.once('dialog', (d) => void d.accept());
  await task(page, 'Works per museum').getByRole('button', { name: 'Show solution' }).click();
  await expect(task(page, 'Works per museum').getByRole('heading', { name: 'Solution' })).toBeVisible();
});

test('an instructor imports the SQL warmup scripts and publishes them in one pull request', async ({ page }) => {
  const github = await fakeGitHub(page, {});
  await signIn(page, SEED.instructor.email, './#/warmups/import');
  await page.locator('input[type=file]').first().setInputFiles('tests/fixtures/warmups/sql-museum.sql');
  await page.locator('input[type=file]').nth(1).setInputFiles('tests/fixtures/warmups/sql-museum.solution.sql');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('heading', { name: '3 warmups' })).toBeVisible();
  await expect(page.getByText('SQL-1 has no tasks and was skipped')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'SQL-4 warmup' })).toContainText('2 tasks · 2 with solutions');

  await page.getByRole('checkbox', { name: 'Data Analytics' }).check();
  await page.getByRole('button', { name: 'Publish all as one pull request' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]!.map((f) => f.path).sort()).toEqual(['content/warmups/sql-warmup-2.md', 'content/warmups/sql-warmup-3.md', 'content/warmups/sql-warmup-4.md']);
  expect(github.recorded.blobs.join('\n')).toContain('dataset: museum');

  // One of them in the editor: its solutions run against the dataset in the browser.
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('listitem').filter({ hasText: 'SQL-2 warmup' }).getByRole('button', { name: 'Open in the editor' }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('SQL-2 warmup: math - CTEs, etc.');
  await expect(page.getByText('2 tasks, 2 with a solution.')).toBeVisible();
  await page.getByRole('button', { name: 'Check solutions' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: /the solution runs \(\d+ rows?\), alternatives agree/ })).toHaveCount(2);
});
