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
  // A table's first rows open and close again.
  await page.getByRole('button', { name: 'Preview', exact: true }).first().click();
  await expect(page.getByRole('region', { name: 'First rows of artists' })).toBeVisible();
  await page.getByRole('button', { name: 'Hide preview' }).click();
  await expect(page.getByRole('region', { name: 'First rows of artists' })).toHaveCount(0);
  // The diagram shows the tables with their keys and how they refer to each other.
  await page.getByRole('button', { name: 'Show diagram' }).click();
  const diagram = page.getByRole('img', { name: 'Entity-relationship diagram: 4 tables, 1 relationship' });
  await expect(diagram).toBeVisible();
  await expect(page.getByText('works.artist_id → artists.artist_id')).toBeVisible();
  await page.getByRole('button', { name: 'Hide diagram' }).click();
  await expect(diagram).toHaveCount(0);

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

  // A task tried already shows its solution without asking, and hides it again.
  await task(page, 'Works per museum').getByRole('button', { name: 'Show solution' }).click();
  await expect(task(page, 'Works per museum').getByRole('heading', { name: 'Solution' })).toBeVisible();
  await task(page, 'Works per museum').getByRole('button', { name: 'Hide solution' }).click();
  await expect(task(page, 'Works per museum').getByRole('heading', { name: 'Solution' })).toHaveCount(0);
  // A finished warmup isn't started over.
  await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
});

test('a student starts a warmup over: code back to the starters, gone from Continue', async ({ page }) => {
  await signUp(page, uniqueEmail('restart'), 'Rita');
  await page.goto('./#/warmups');
  await page.getByRole('link', { name: 'SQL basics warmup' }).click();
  await write(page, 1, 'SELECT 1');
  await task(page, 'Explore').getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByText('1 of 3 tasks solved')).toBeVisible();
  await page.goto('./#/');
  await expect(page.getByRole('region', { name: 'Continue' }).getByRole('link', { name: /SQL basics warmup/ })).toBeVisible();

  await page.goto('./#/warmups');
  await page.getByRole('link', { name: 'SQL basics warmup' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByText('0 of 3 tasks solved')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your SQL for task 1' })).not.toContainText('SELECT 1');
  await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
  await page.goto('./#/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Continue' }).getByRole('link', { name: /SQL basics warmup/ })).toHaveCount(0);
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

  // Tried as a student before publishing: the tasks run on the dataset, nothing is recorded.
  await page.getByLabel('Title', { exact: true }).fill('Averages and subqueries');
  await page.getByRole('button', { name: 'Try as a student' }).click();
  const preview = page.getByRole('region', { name: 'Preview: Averages and subqueries' });
  await expect(preview.getByRole('heading', { name: /What is the average sales price/ })).toBeVisible();
  await write(page, 1, 'SELECT AVG(sale_price) FROM product_prices;');
  await preview.getByRole('button', { name: 'Check' }).first().click();
  await expect(preview.getByText('Correct: same result as the reference solution.')).toBeVisible();
  await expect(preview.getByRole('button', { name: 'Report a problem' })).toHaveCount(0);

  // Back to the import: it is as it was, and the edited warmup is marked.
  await page.getByRole('link', { name: 'Back to the import' }).click();
  await expect(page.getByRole('heading', { name: '3 warmups' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'SQL-2 warmup' })).toContainText('edited in the editor');

  // The draft waits on the warmups page.
  await page.goto('./#/warmups');
  const drafts = page.getByRole('region', { name: 'Drafts' });
  await expect(drafts.getByRole('link', { name: 'Averages and subqueries' })).toBeVisible();
  await drafts.getByRole('link', { name: 'Averages and subqueries' }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Averages and subqueries');
});

test('a student runs Python in the browser: notebook namespace, checks, plots', async ({ page }, testInfo) => {
  // Pyodide and pandas come from the CDN (tens of MB); the phone project would only download them again.
  test.skip(testInfo.project.name === 'phone', 'same code path as desktop');
  test.setTimeout(240_000);
  await signUp(page, uniqueEmail('python'), 'Pia');
  await page.goto('./#/warmups/python-basics-warmup');
  await expect(page.getByText(/Python is ready \(started in [\d.]+ s\)/)).toBeVisible({ timeout: 180_000 });
  await expect(page.getByText('/data/grades.csv', { exact: true })).toBeVisible();
  await expect(page.getByText('0 of 2 tasks solved (bonus: 0 of 1)')).toBeVisible();

  const code = async (n: number, text: string) => {
    const editor = page.getByRole('textbox', { name: `Your Python for task ${n}` });
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(text);
    await page.keyboard.press('Escape');
  };

  // The setup's variables are there; a DataFrame shows as a table, errors as a traceback.
  const first = task(page, 'Mean grade');
  await code(1, 'grades.head(2)');
  await first.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(first.getByRole('region', { name: 'Result of task 1' }).getByRole('row')).toHaveCount(3);
  await code(1, 'mean_grade = grades["grade"].max()');
  await first.getByRole('button', { name: 'Check' }).click();
  await expect(first.getByText("mean_grade differs from the solution's:")).toBeVisible();
  await expect(first.getByText(/expected 2\.06\d*, got 3\.3/)).toBeVisible();
  await code(1, 'mean_grade = grades.grade.mean()');
  await first.getByRole('button', { name: 'Check' }).click();
  await expect(first.getByText('Correct: matches the reference solution.')).toBeVisible();

  // Asserts give the author's message; variables from task 1 live on.
  const second = task(page, 'Best student');
  await code(2, 'best = grades.loc[grades["grade"].idxmax(), "name"]\nprint(mean_grade)');
  await second.getByRole('button', { name: 'Check' }).click();
  await expect(second.getByText('best should be the name of the student with the lowest grade.')).toBeVisible();
  await expect(second.getByText(/2\.06\d*/)).toBeVisible();
  await code(2, 'best = grades.sort_values("grade").name.iloc[0]');
  await second.getByRole('button', { name: 'Check' }).click();
  await expect(second.getByText('Correct: matches the reference solution.')).toBeVisible();
  await expect(page.getByText('2 of 2 tasks solved (bonus: 0 of 1)')).toBeVisible();

  // Plots come back as images; a traceback starts at the student's code.
  const plot = task(page, 'Plot');
  await code(3, 'grades.plot.scatter(x="hours", y="grade")');
  await plot.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(plot.getByRole('img', { name: 'Figure 1 of Result of task 3' })).toBeVisible();
  await code(3, 'x = 1\ny = x / 0');
  await plot.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(plot.getByText(/File "<task 3>", line 2[\s\S]*ZeroDivisionError: division by zero/)).toBeVisible();

  // Restarting forgets the namespace: later tasks offer to run the ones above.
  await page.getByRole('button', { name: 'Restart Python' }).click();
  await expect(page.getByText(/Python is ready/)).toBeVisible({ timeout: 60_000 });
  await expect(second.getByText("This task builds on the one above, which hasn't run since Python started.")).toBeVisible();
  await second.getByRole('button', { name: 'Run all above' }).click();
  await expect(second.getByText(/builds on/)).toHaveCount(0);
});

test('an instructor imports a Colab notebook into a Python warmup', async ({ page }) => {
  await fakeGitHub(page, {});
  await signIn(page, SEED.instructor.email, './#/warmups/import');
  await page.locator('input[type=file]').first().setInputFiles('tests/fixtures/warmups/python-kmeans.ipynb');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('heading', { name: '1 warmup' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Python kmeans' })).toContainText('7 tasks · 0 with solutions');
  // The setup reads a Google Sheet: a copy goes into a new dataset (uploaded, as the download may be refused).
  await expect(page.getByRole('button', { name: 'Download a copy' })).toBeVisible();
  await page.getByLabel(/^Upload the data of https:\/\/docs\.google\.com/).setInputFiles('tests/fixtures/warmups/foods.csv');
  await expect(page.getByText('Copy: data.csv (4 lines)')).toBeVisible();
  await expect(page.getByText('The setup reads /data/data.csv instead of the web addresses.')).toBeVisible();
  await page.getByRole('listitem').filter({ hasText: 'Python kmeans' }).getByRole('button', { name: 'Open in the editor' }).click();
  await expect(page.getByRole('combobox', { name: 'Language' })).toHaveValue('python');
  await expect(page.getByLabel('Python packages')).toHaveValue('pandas, scikit-learn, seaborn');
  await expect(page.getByText('7 tasks, 0 with a solution.')).toBeVisible();
  // The new dataset came along and is the warmup's data.
  await expect(page.getByText('New dataset in this pull request: Python kmeans: data (python-kmeans-data) with data.csv.')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Dataset' })).toHaveValue('python-kmeans-data');
  await expect(page.getByLabel('Introduction and tasks (Markdown)')).toContainText('"/data/data.csv"');

  // Solutions added later from a notebook, matched by order.
  const solutions = JSON.stringify({ cells: [{ cell_type: 'markdown', source: '## Exercise 1: Scaler' }, { cell_type: 'code', source: 'from sklearn.preprocessing import StandardScaler\nscaler = StandardScaler()' }] });
  await page.getByText('Solutions from a notebook').locator('input[type=file]').setInputFiles({ name: 'solutions.ipynb', mimeType: 'application/json', buffer: Buffer.from(solutions) });
  await expect(page.getByText('7 tasks, 1 with a solution.')).toBeVisible();
});
