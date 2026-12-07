import { expect, test, type Browser, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { expectNoOverflow, newBatch, signIn, signUp, uniqueEmail } from './helpers';

// Assignments (step 35): an instructor gives a batch a task, a student hands in text and a file,
// the instructor opens the file, rates it and sends it back, and the student hands in round 2.

async function studentIn(browser: Browser, code: string, name: string) {
  const page = await browser.newPage();
  await signUp(page, uniqueEmail(name.toLowerCase()), name, code);
  return page;
}

test('hand in, review, send back and hand in again', async ({ page, browser }) => {
  const batch = await newBatch('tasks');
  const ada = await studentIn(browser, batch.code, 'Ada');
  // Desktop and phone runs share the instructor, so each run's assignment has its own title.
  const title = `Reply to the text ${batch.name}`;

  // The instructor creates and publishes the assignment for the batch.
  await signIn(page, SEED.instructor.email, `./#/assignments/new?batch=${batch.id}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Task (Markdown)').fill('Read the **article** and write what you think.');
  await page.getByLabel('Starter file').setInputFiles({ name: 'article.md', mimeType: 'text/markdown', buffer: Buffer.from('# The article\n') });
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Ada/ })).toContainText('To do');
  await expectNoOverflow(page);

  // The student sees it, with the count on the navigation entry, and hands in.
  await ada.goto('./#/assignments');
  await expect(ada.getByRole('link', { name: /Assignments/ }).first()).toContainText('1');
  await ada.getByRole('link', { name: title }).click();
  await expect(ada.getByText('article', { exact: true })).toBeVisible();
  await expect(ada.getByRole('region', { name: 'Starter file' }).getByText('article.md')).toBeVisible();
  await ada.getByLabel('Text', { exact: true }).fill('I liked it.');
  await ada.getByLabel('Add files').setInputFiles({ name: 'answer.py', mimeType: 'text/x-python', buffer: Buffer.from('print("hello from ada")\n') });
  await expect(ada.getByText('answer.py')).toBeVisible();
  await ada.getByRole('button', { name: 'Hand in' }).click();
  await expect(ada.getByText('Handed in.')).toBeVisible();
  await expect(ada.getByRole('button', { name: 'Update submission' })).toBeVisible();
  await expectNoOverflow(ada);

  // The instructor finds it under "To review", opens the file, rates it and sends it back.
  await page.goto('./#/assignments');
  await page.getByRole('tab', { name: /^To review/ }).click();
  await page.getByRole('link', { name: `Ada: ${title}` }).click();
  await expect(page.getByText('I liked it.')).toBeVisible();
  await page.getByRole('button', { name: 'Show answer.py' }).click();
  await expect(page.getByText('print("hello from ada")')).toBeVisible();
  await page.getByRole('radio', { name: 'Partial' }).check();
  await page.getByLabel('Feedback').fill('Say why you liked it.');
  await page.getByRole('button', { name: 'Rate and send back' }).click();
  await expect(page.getByText('Sent back with your feedback.')).toBeVisible();
  await expectNoOverflow(page);

  // The student sees the feedback and hands in round 2.
  await ada.goto('./#/assignments');
  await ada.getByRole('link', { name: title }).click();
  await expect(ada.getByRole('heading', { name: 'Sent back to you' })).toBeVisible();
  await expect(ada.getByText('Say why you liked it.').first()).toBeVisible();
  await ada.getByLabel('Text', { exact: true }).fill('I liked it because it was clear.');
  await ada.getByRole('button', { name: 'Hand in' }).click();
  await expect(ada.getByText('Handed in.')).toBeVisible();
  await expect(ada.getByRole('heading', { name: 'Earlier rounds' })).toBeVisible();

  // Rated complete: the student sees the rating (the task shows ratings).
  await page.goto('./#/assignments');
  await page.getByRole('tab', { name: /^To review/ }).click();
  await page.getByRole('link', { name: `Ada: ${title}` }).click();
  await expect(page.getByText('I liked it because it was clear.')).toBeVisible();
  // The rating from round 1 is selected again.
  await expect(page.getByRole('radio', { name: 'Partial' })).toBeChecked();
  // Round 2 kept the file: it moved into the new round.
  await page.getByRole('button', { name: 'Show answer.py' }).first().click();
  await expect(page.getByText('print("hello from ada")').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Correct/Complete' }).check();
  await page.getByRole('button', { name: 'Save rating' }).click();
  await expect(page.getByText('Rating saved.')).toBeVisible();
  await ada.reload();
  await expect(ada.getByRole('heading', { name: 'Rated' })).toBeVisible();
  await expect(ada.getByText('Correct/Complete').first()).toBeVisible();
  // Reopened, the review shows the saved rating.
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Correct/Complete' })).toBeChecked();

  // Storage (step 37): the estimate, all files as one download, then deleting them once archived.
  await page.getByRole('link', { name: title }).click();
  const storage = page.getByRole('region', { name: 'Storage' });
  await expect(storage).toContainText(/About .* \(files: /);
  const download = page.waitForEvent('download');
  await storage.getByRole('button', { name: 'Download all files' }).click();
  expect((await download).suggestedFilename()).toBe(`${title}.zip`);
  await page.getByRole('button', { name: 'Archive' }).click();
  await storage.getByRole('button', { name: 'Delete files…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(storage).toContainText('Files deleted on');
  await page.getByRole('row', { name: /Ada/ }).getByRole('link', { name: 'Open' }).click();
  await page.getByRole('button', { name: 'Show answer.py' }).first().click();
  await expect(page.getByText('This file was deleted to free storage.')).toBeVisible();
});

/** Replaces the code in a CodeMirror editor in one input (key by key drops keys on Android). */
async function write(page: Page, label: string, code: string) {
  const editor = page.getByRole('textbox', { name: label });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
  await page.keyboard.press('Escape');
}

test('automatic SQL checks run in the reviewer’s browser and only instructors see them', async ({ page, browser }) => {
  const batch = await newBatch('checks');
  const ada = await studentIn(browser, batch.code, 'Ada');
  const title = `Museum queries ${batch.name}`;

  await signIn(page, SEED.instructor.email, `./#/assignments/new?batch=${batch.id}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Task (Markdown)').fill('Count the museums, then list the artists.');
  await page.getByLabel('Checks', { exact: true }).selectOption('sql');
  await page.getByLabel('Check 1: title').fill('Museum count');
  await write(page, 'Check 1: solution', 'SELECT COUNT(*) FROM museums');
  await page.getByRole('button', { name: 'Add check' }).click();
  await page.getByLabel('Check 2: title').fill('Artist names');
  await write(page, 'Check 2: solution', 'SELECT 42');
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

  // The student hands in a .sql file: the first statement is right, the second isn't.
  await ada.goto('./#/assignments');
  await ada.getByRole('link', { name: title }).click();
  await ada.getByLabel('Add files').setInputFiles({ name: 'answer.sql', mimeType: 'text/plain', buffer: Buffer.from('SELECT COUNT(*) FROM museums;\nSELECT 1;\n') });
  await expect(ada.getByText('answer.sql')).toBeVisible();
  await ada.getByRole('button', { name: 'Hand in' }).click();
  await expect(ada.getByText('Handed in.')).toBeVisible();
  await expect(ada.getByText('Automatic checks')).toHaveCount(0);

  // Opening the assignment runs the checks; the review page shows each one.
  await page.reload();
  await expect(page.getByRole('row', { name: /Ada/ })).toContainText('1/2', { timeout: 60_000 });
  await page.getByRole('row', { name: /Ada/ }).getByRole('link', { name: 'Review' }).click();
  const panel = page.getByRole('region', { name: 'Automatic checks' });
  await expect(panel.getByText('Museum count')).toBeVisible();
  await expect(panel.getByText('Passed')).toBeVisible();
  await expect(panel.getByText(/Expected 1 rows, got 1|or different values/)).toBeVisible();
  await expectNoOverflow(page);
});

test('automatic Python checks run on a notebook’s code with the dataset under /data/', async ({ page, browser }, testInfo) => {
  // Pyodide and pandas come from the CDN (tens of MB); the phone project would only download them again.
  test.skip(testInfo.project.name === 'phone', 'same code path as desktop');
  test.setTimeout(240_000);
  const batch = await newBatch('pychecks');
  const ada = await studentIn(browser, batch.code, 'Ada');
  const title = `Grades ${batch.name}`;

  await signIn(page, SEED.instructor.email, `./#/assignments/new?batch=${batch.id}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Checks', { exact: true }).selectOption('python');
  await page.getByLabel('Dataset').selectOption({ label: 'Grades' });
  await page.getByLabel('Check 1: title').fill('All rows read');
  await write(page, 'Check 1: asserts', 'assert len(df) == 5, f"got {len(df)} rows"');
  await page.getByRole('button', { name: 'Add check' }).click();
  await page.getByLabel('Check 2: title').fill('Mean grade');
  await write(page, 'Check 2: asserts', 'assert mean_grade < 1.5, f"mean_grade is {mean_grade}"');
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

  const notebook = JSON.stringify({
    cells: [
      { cell_type: 'code', source: ['%matplotlib inline\n', 'import pandas as pd\n', "df = pd.read_csv('/data/grades.csv')"] },
      { cell_type: 'code', source: "mean_grade = df['grade'].mean()" },
    ],
  });
  await ada.goto('./#/assignments');
  await ada.getByRole('link', { name: title }).click();
  await ada.getByLabel('Add files').setInputFiles({ name: 'grades.ipynb', mimeType: 'application/json', buffer: Buffer.from(notebook) });
  await ada.getByRole('button', { name: 'Hand in' }).click();
  await expect(ada.getByText('Handed in.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('row', { name: /Ada/ })).toContainText('1/2', { timeout: 180_000 });
  await page.getByRole('row', { name: /Ada/ }).getByRole('link', { name: 'Review' }).click();
  const panel = page.getByRole('region', { name: 'Automatic checks' });
  await expect(panel.getByText('An assert failed')).toBeVisible();
  await expect(panel.getByText(/mean_grade is/)).toBeVisible();
});
