import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn } from './helpers';

// The fake GitHub serves the test content under the repository paths the catalog points to.
const QUIZ_FILE = 'content/quizzes/uml-clustering.md';
const quizText = () => readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8');

test('an instructor edits a library quiz and publishes a minimal pull request', async ({ page }) => {
  const github = await fakeGitHub(page, { [QUIZ_FILE]: quizText() });
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Edit' }).click();

  const title = page.getByLabel('Title', { exact: true });
  await expect(title).toHaveValue('Unsupervised learning and clustering');
  await title.fill('Unsupervised learning and clustering (revised)');
  await page.getByRole('button', { name: 'Publish…' }).click();

  const dialog = page.getByRole('dialog', { name: 'Publish as pull request' });
  await expect(dialog.getByText(`Publishing as ${SEED.instructor.githubName} on GitHub.`)).toBeVisible();
  await expect(dialog.getByLabel('Title of the pull request')).toHaveValue('Update quiz "Unsupervised learning and clustering (revised)"');
  await dialog.getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  // One commit with one file, changed only where it was edited (plus the author list).
  expect(github.recorded.trees).toEqual([[{ path: QUIZ_FILE, sha: 'blob-1' }]]);
  const before = quizText().split('\n');
  const after = github.recorded.blobs[0]!.split('\n');
  expect(after.length).toBe(before.length);
  expect(after.filter((line, i) => line !== before[i])).toEqual([
    'title: Unsupervised learning and clustering (revised)',
    `authors: [mhoffmann-wbs, ${SEED.instructor.githubName}]`,
  ]);
  expect(github.recorded.pulls[0]!.head).toMatch(/^content\/quiz-uml-clustering-\d{8}-\d{4}$/);
  expect(github.recorded.pulls[0]!.body).toContain('Quiz details changed');
  expect(github.recorded.pulls[0]!.body).toContain(`Published from PracticeHub by @${SEED.instructor.githubName}.`);
});

test('a change on GitHub meanwhile is shown instead of being overwritten', async ({ page }) => {
  const github = await fakeGitHub(page, { [QUIZ_FILE]: quizText() });
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await page.getByLabel('Title', { exact: true }).fill('My title');
  github.changeOnMain(QUIZ_FILE, quizText().replace('title: Unsupervised learning and clustering', 'title: Their title'));

  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Someone changed this file on GitHub since you opened it.')).toBeVisible();
  await expect(page.getByLabel('Version on GitHub now')).toHaveValue(/title: Their title/);
  await page.getByRole('button', { name: 'Load the GitHub version into the editor' }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Their title');
  expect(github.recorded.pulls).toEqual([]);
});

test('a new material page with a new topic goes into one pull request', async ({ page }) => {
  const topics = readFileSync('tests/fixtures/content/topics.yml', 'utf8');
  const github = await fakeGitHub(page, { 'content/topics.yml': topics });
  await signIn(page, SEED.instructor.email, './#/material/repo/new');

  await page.getByLabel('Title', { exact: true }).fill('Window functions');
  await expect(page.getByLabel('Id', { exact: true })).toHaveValue('window-functions');
  await page.getByRole('button', { name: 'New topic' }).click();
  await page.getByLabel('Topic name (English)').fill('Window functions');
  await page.getByLabel('Topic name (German)').fill('Fensterfunktionen');
  await page.getByRole('button', { name: 'Add topic' }).click();
  await page.getByLabel('Text (Markdown)').fill('## Ranking\n\nUse `RANK() OVER (...)`.');
  await page.getByLabel('Link', { exact: true }).fill('https://dev.mysql.com/doc/refman/8.4/en/window-functions.html');
  await page.getByLabel('Link title').fill('MySQL window functions');
  await page.getByRole('button', { name: 'Insert at the end' }).click();
  await expect(page.getByRole('region', { name: 'Preview' }).getByRole('link', { name: 'MySQL window functions' })).toBeVisible();

  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  expect(github.recorded.trees[0]!.map((f) => f.path)).toEqual(['content/materials/window-functions.md', 'content/topics.yml']);
  const [page_, topicsYml] = github.recorded.blobs;
  expect(page_).toContain('topics: [window-functions]');
  expect(page_).toContain('[MySQL window functions](https://dev.mysql.com/doc/refman/8.4/en/window-functions.html)');
  expect(topicsYml!.startsWith(topics)).toBe(true);
  expect(topicsYml!.slice(topics.length)).toBe('- id: window-functions\n  name: { en: Window functions, de: Fensterfunktionen }\n  courses: [data-science]\n');
});

test('editing needs a GitHub connection; students see no publishing tools', async ({ page, browser }) => {
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await expect(page.getByRole('button', { name: 'Connect GitHub' })).toBeVisible();

  const student = await browser.newPage();
  await signIn(student, SEED.student.email, './#/quizzes/uml-clustering');
  await expect(student.getByRole('button', { name: 'Start' })).toBeVisible();
  await expect(student.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await expect(student.getByRole('link', { name: 'Publishing' })).toHaveCount(0);
  await student.goto('./#/publishing');
  await expect(student.getByRole('heading', { name: 'For instructors only' })).toBeVisible();
  await student.close();
});
