import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { expectNoOverflow, signIn, signUp, uniqueEmail } from './helpers';

const QUIZ = 'Unsupervised learning and clustering';
const QUIZ_FILE = 'content/quizzes/uml-clustering.md';
const FIRST = 'Which of the following can be done with unsupervised machine learning?';

test('a report from a quiz reaches the inbox, opens the question in the editor, and the reporter sees the answer', async ({ page, browser }) => {
  const name = `Reporter ${Math.floor(Math.random() * 1e6)}`;
  const message = `Option two is right too (${name}).`;
  await signUp(page, uniqueEmail('report'), name);
  await page.goto('./#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('checkbox', { name: /Clustering data into groups/ }).click();
  // Only answered questions can be reported.
  await expect(page.getByRole('button', { name: 'Report a problem' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Report a problem' }).click();

  const dialog = page.getByRole('dialog', { name: 'Report a problem' });
  await expect(dialog.getByText(FIRST)).toBeVisible();
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(dialog.getByText("Choose what's wrong.")).toBeVisible();
  await dialog.getByLabel('The answer is wrong').check();
  await dialog.getByLabel('Details (optional)').fill(message);
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Thanks! Your instructors will look at it.')).toBeVisible();

  // The instructor finds it in the inbox (the navigation entry counts open reports).
  const instructor = await browser.newPage();
  const github = await fakeGitHub(instructor, {
    [QUIZ_FILE]: readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8'),
    'content/quizzes/images/uml-clustering/clusters.svg': readFileSync('tests/fixtures/content/quizzes/images/uml-clustering/clusters.svg', 'utf8'),
  });
  await signIn(instructor, SEED.instructor.email, './#/reports');
  await expect(instructor.getByRole('navigation', { name: 'Main navigation' }).first().getByRole('link', { name: /Reports.*open report/ })).toBeVisible();
  const report = instructor.getByRole('article', { name: `Report by ${name}` });
  await expect(report.getByText(message)).toBeVisible();
  await expect(report.getByText(FIRST)).toBeVisible();
  await expect(instructor.getByRole('region', { name: QUIZ }).getByRole('link', { name: QUIZ })).toBeVisible();

  // "Open in editor" selects the reported question; the pull request names the report.
  await report.getByRole('link', { name: 'Open in editor' }).click();
  await expect(instructor).toHaveURL(/#\/quizzes\/uml-clustering\/edit\?item=q-5q6m&reports=/);
  const selected = instructor.locator('li[data-selected]');
  await expect(selected).toHaveCount(1);
  await expect(selected.getByLabel('Question', { exact: true })).toHaveValue(FIRST);
  await expect(selected.getByLabel('Question', { exact: true })).toBeFocused();
  await selected.getByLabel('Question', { exact: true }).fill(`${FIRST} (all that apply)`);
  await instructor.getByRole('button', { name: 'Publish…' }).click();
  await instructor.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(instructor.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  // Every open report on this question (the other browser's run may have sent one too).
  expect(github.recorded.pulls[0]!.body).toMatch(/### Problem reports\nAnswers `[A-Za-z0-9]+`/);

  // Marked fixed with a reply.
  await instructor.goto('./#/reports');
  await report.getByLabel('Status').selectOption('Fixed');
  await report.getByLabel('Reply to the student').fill('Fixed, thanks!');
  await report.getByRole('button', { name: 'Save' }).click();
  await expect(instructor.getByText('Saved. The student sees the new status.')).toBeVisible();
  await instructor.getByRole('tab', { name: 'Answered' }).click();
  await expect(instructor.getByRole('article', { name: `Report by ${name}` })).toBeVisible();
  await instructor.close();

  // The reporter sees the answer: a count on the account menu, then the list.
  const menu = page.getByRole('button', { name: `Account menu for ${name} (1 new answer to your reports)` });
  await expect(menu).toBeVisible();
  await menu.click();
  await page.getByRole('menuitem', { name: /Your reports/ }).click();
  await expect(page.getByRole('heading', { name: 'Your reports', level: 1 })).toBeVisible();
  await expect(page.getByText('Fixed, thanks!')).toBeVisible();
  await expect(page.getByText('New answer')).toBeVisible();
  await expect(page.getByRole('button', { name: `Account menu for ${name}` })).toBeVisible();
});

test('a material page is reported as a whole and opens in its editor', async ({ page, browser }) => {
  const name = `Reader ${Math.floor(Math.random() * 1e6)}`;
  await signUp(page, uniqueEmail('page'), name);
  await page.goto('./#/material/interactive-apps');
  await page.getByRole('button', { name: 'Report a problem with this page' }).click();
  const dialog = page.getByRole('dialog', { name: 'Report a problem' });
  await dialog.getByLabel("Code, dataset or link doesn't work").check();
  await dialog.getByLabel('Details (optional)').fill(`A link is dead (${name}).`);
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Thanks! Your instructors will look at it.')).toBeVisible();

  const instructor = await browser.newPage();
  await fakeGitHub(instructor, { 'content/materials/interactive-apps.md': readFileSync('tests/fixtures/content/materials/interactive-apps.md', 'utf8') });
  await signIn(instructor, SEED.instructor.email, './#/reports');
  const report = instructor.getByRole('article', { name: `Report by ${name}` });
  await expect(report.getByText('Whole page')).toBeVisible();
  await report.getByRole('link', { name: 'Open in editor' }).click();
  // Every open report on the page (the other project may have sent one too), no item selected.
  await expect(instructor).toHaveURL(/#\/material\/interactive-apps\/edit\?reports=[A-Za-z0-9%]+$/);
  await instructor.close();
});

test('a report is fixed by itself once the pull request that answers it is merged', async ({ page, browser }) => {
  const name = `Merger ${Math.floor(Math.random() * 1e6)}`;
  await signUp(page, uniqueEmail('merge'), name);
  await page.goto('./#/material/exam-prep-apps');
  await page.getByRole('button', { name: 'Report a problem with this page' }).click();
  const dialog = page.getByRole('dialog', { name: 'Report a problem' });
  await dialog.getByLabel('Typo or wording').check();
  await dialog.getByLabel('Details (optional)').fill(`Typo in the intro (${name}).`);
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Thanks! Your instructors will look at it.')).toBeVisible();

  // A pull request number of its own, so other tests' inbox checks don't touch it.
  const pull = 1000 + Math.floor(Math.random() * 1e6);
  const instructor = await browser.newPage();
  const github = await fakeGitHub(instructor, { 'content/materials/exam-prep-apps.md': readFileSync('tests/fixtures/content/materials/exam-prep-apps.md', 'utf8') }, { firstPull: pull });
  await signIn(instructor, SEED.instructor.email, './#/reports');
  const report = instructor.getByRole('article', { name: `Report by ${name}` });
  await report.getByRole('link', { name: 'Open in editor' }).click();
  const description = instructor.getByRole('region', { name: 'Quiz details' }).getByLabel('Description (optional)');
  await description.fill(`${await description.inputValue()} Fixed.`);
  await instructor.getByRole('button', { name: 'Publish…' }).click();
  await instructor.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(instructor.getByText(`Pull request #${pull} is open on GitHub.`)).toBeVisible();

  // While it is open, the report says a fix is in review.
  await instructor.goto('./#/reports');
  await expect(report.getByRole('link', { name: `Fix in review: pull request #${pull}` })).toBeVisible();

  // Merged: the next visit to the inbox closes the report with a reply.
  // Stay on the open tab (the only one that checks pull requests) until the reporter sees the
  // answer; right after the reload the report is hidden only because the list is still loading.
  github.merge(pull);
  await instructor.reload();
  await expect(page.getByRole('button', { name: `Account menu for ${name} (1 new answer to your reports)` })).toBeVisible();
  await expect(report).toBeHidden();
  await instructor.getByRole('tab', { name: 'Answered' }).click();
  await expect(report.getByText(`Fixed in the library (pull request #${pull}). Thanks for reporting it!`)).toBeVisible();
  // Answered reports can be deleted; the tab bar doesn't scroll.
  await expectNoOverflow(instructor);
  expect(await instructor.getByRole('tablist').evaluate((bar) => bar.scrollHeight - bar.clientHeight)).toBe(0);
  await report.getByRole('button', { name: 'Delete' }).click();
  await instructor.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(instructor.getByText('Report deleted.')).toBeVisible();
  await expect(report).toHaveCount(0);
  await instructor.close();
});
