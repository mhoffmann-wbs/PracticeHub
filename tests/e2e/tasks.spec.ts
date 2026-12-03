import { expect, test, type Browser } from '@playwright/test';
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
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Ada/ })).toContainText('To do');
  await expectNoOverflow(page);

  // The student sees it, with the count on the navigation entry, and hands in.
  await ada.goto('./#/assignments');
  await expect(ada.getByRole('link', { name: /Assignments/ }).first()).toContainText('1');
  await ada.getByRole('link', { name: title }).click();
  await expect(ada.getByText('article')).toBeVisible();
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
  await page.getByRole('radio', { name: 'Correct/Complete' }).check();
  await page.getByRole('button', { name: 'Save rating' }).click();
  await expect(page.getByText('Rating saved.')).toBeVisible();
  await ada.reload();
  await expect(ada.getByRole('heading', { name: 'Rated' })).toBeVisible();
  await expect(ada.getByText('Correct/Complete').first()).toBeVisible();
});
