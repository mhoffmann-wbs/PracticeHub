import { expect, test, type Page } from '@playwright/test';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import LZString from 'lz-string';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn, signUp, uniqueEmail } from './helpers';

const QUIZ = 'Unsupervised learning and clustering';
const FIRST_RIGHT = ['Clustering data into groups', 'Compressing/remapping a high dimensional dataset', 'Identifying anomalies in the dataset'];

async function answerFirstQuestion(page: Page) {
  await expect(page.getByText('Question 1 of 22')).toBeVisible();
  for (const option of FIRST_RIGHT) await page.getByRole('checkbox', { name: new RegExp(option) }).click();
}

test('a library quiz: check, pause and continue, submit, review, history and progress', async ({ page }) => {
  const name = `Quizzer ${Date.now() % 1e6}`;
  await signUp(page, uniqueEmail('quiz'), name);
  await page.goto('./#/quizzes');
  await page.getByRole('link', { name: QUIZ }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  // The first question shows an image from the quiz's images folder.
  const image = page.getByRole('img', { name: 'Three clusters of points' });
  await expect.poll(() => image.evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0);

  await answerFirstQuestion(page);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').getByText('Correct')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Question 2 of 22')).toBeVisible();

  // The attempt survives a reload.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue at question 2 of 22' })).toBeVisible();

  // A fresh attempt with answers at the end; skip to the last question and submit.
  await page.getByLabel(/At the end/).check();
  await page.getByRole('button', { name: 'Start over' }).click();
  await answerFirstQuestion(page);
  for (let i = 0; i < 21; i++) await page.getByRole('button', { name: /^(Next|Skip)$/ }).click();
  await expect(page.getByText('Question 22 of 22')).toBeVisible();
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByText('1 of 22 points')).toBeVisible();
  // The first finished quiz earns a badge, celebrated right away.
  const celebration = page.getByRole('status').filter({ hasText: 'Badge earned' });
  await expect(celebration).toContainText('First quiz');
  await celebration.getByRole('button', { name: 'Dismiss' }).click();
  await expect(celebration).toBeHidden();
  await expect(page.getByRole('button', { name: 'Retry 21 wrong questions' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible();

  // The attempt is saved and can be reviewed later.
  await page.goto('./#/quizzes?tab=history');
  await page.getByRole('link', { name: QUIZ }).click();
  await expect(page.getByText('1 of 22 points')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toHaveCount(1);

  await page.goto('./#/progress');
  const quizzes = page.getByRole('region', { name: 'Quiz' });
  await expect(quizzes.getByRole('link', { name: QUIZ })).toBeVisible();
  await expect(quizzes.getByText('Done', { exact: true })).toBeVisible();

  const saved = await asAdmin(async (db) => (await getDocs(query(collection(db, 'attempts'), where('title', '==', QUIZ)))).docs.map((d) => d.data()));
  expect(saved.some((a) => a.points === 1 && a.maxPoints === 22 && a.answered === 1)).toBe(true);

  // Today: the practice started a streak, earned XP (one right answer: 5, the finished quiz: 20) and the first badge.
  await page.goto('./#/');
  await expect(page.getByRole('heading', { name: 'Today', level: 1 })).toBeVisible();
  await expect(page.getByText('You practised today.')).toBeVisible();
  await expect(page.getByText('XP today').locator('..')).toContainText('25');
  await expect(page.getByText('New badge: First quiz')).toBeVisible();
  await page.goto('./#/account/profile');
  const game = page.getByRole('region', { name: 'Streaks, XP and badges' });
  await expect(game.getByRole('listitem').filter({ hasText: 'First quiz' })).toContainText('Earned');
  await game.getByRole('checkbox', { name: 'Show streaks, XP and badges' }).uncheck();
  await page.goto('./#/');
  await expect(page.getByText('XP today')).toBeHidden();
});

test('own quizzes: build in the editor, play, share as a link', async ({ page, context }) => {
  await signUp(page, uniqueEmail('maker'), 'Maker');
  await page.goto('./#/quizzes?tab=mine');
  await page.getByRole('button', { name: 'New quiz' }).click();

  await page.getByLabel('Title', { exact: true }).fill('Capitals');
  const first = page.getByRole('listitem').filter({ hasText: 'Question 1' });
  await first.getByLabel('Question', { exact: true }).fill('Capital of France?');
  await first.getByLabel('Option 1', { exact: true }).fill('Paris');
  await first.getByLabel('Option 2', { exact: true }).fill('Lyon');
  await first.getByLabel('Option 1 is right').check();

  await page.getByRole('button', { name: 'Add question' }).click();
  const second = page.getByRole('listitem').filter({ hasText: 'Question 2' });
  await second.getByLabel('Question type').selectOption({ label: 'Text answer' });
  await second.getByLabel('Question', { exact: true }).fill('Capital of Germany?');
  await second.getByLabel('Accepted answers').fill('Berlin');

  // The Markdown view shows the same quiz in the repo format.
  await page.getByRole('tab', { name: 'Markdown' }).click();
  await expect(page.getByLabel('Quiz file')).toHaveValue(/## Capital of France\? \{#q-[a-z0-9]+ \.single\}\n\n- \[x\] Paris/);
  await page.getByRole('tab', { name: 'Form' }).click();

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Capitals', level: 1 })).toBeVisible();

  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('radio', { name: /Paris/ }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Capital of Germany?').fill('  berlin ');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').getByText('Correct')).toBeVisible();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('2 of 2 points')).toBeVisible();

  await page.getByRole('button', { name: 'Back to the quiz' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  const link = await page.getByLabel('Share link').inputValue();
  expect(link).toContain('#/quizzes/shared/');

  const friend = await context.newPage();
  await friend.goto(link);
  await expect(friend.getByRole('heading', { name: 'Capitals', level: 1 })).toBeVisible();
  await expect(friend.getByText('Someone shared this quiz with you.')).toBeVisible();
  await friend.getByRole('button', { name: 'Start' }).click();
  await expect(friend.getByText('Capital of France?')).toBeVisible();
});

test('importing a Mentimeter export opens it in the editor', async ({ page }) => {
  await signUp(page, uniqueEmail('importer'), 'Importer');
  await page.goto('./#/quizzes/mine/import');
  await page.getByLabel('Choose file').setInputFiles('tests/fixtures/quizzes/mentimeter-uml.xlsx');
  await expect(page.getByRole('heading', { name: 'New quiz' })).toBeVisible();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('mentimeter uml');
  await expect(page.getByRole('listitem').filter({ hasText: 'Question 23' })).toBeVisible();

  await page.getByLabel('Title', { exact: true }).fill('Clustering (imported)');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose at least one course.')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Data Science' }).check();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Clustering (imported)', level: 1 })).toBeVisible();
  await expect(page.getByText('22 questions')).toBeVisible();
});

test("the editor's Import tab loads a Mentimeter export into the form", async ({ page }) => {
  await signUp(page, uniqueEmail('tab-importer'), 'Tab importer');
  await page.goto('./#/quizzes/mine/new');
  await page.getByRole('tab', { name: 'Import' }).click();
  await page.getByLabel('Choose file').setInputFiles('tests/fixtures/quizzes/mentimeter-uml.xlsx');
  await expect(page.getByRole('tab', { name: 'Form' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('mentimeter uml');
  await expect(page.getByRole('listitem').filter({ hasText: 'Question 23' })).toBeVisible();
});

test("an instructor adds a student's shared quiz to the library, hidden and without the student's claims", async ({ page }) => {
  // What a student's share link carries; it claims a GitHub author and public visibility.
  const source = readFileSync('tests/fixtures/content/quizzes/sql-checkpoint.md', 'utf8')
    .replace('id: sql-checkpoint', 'id: student-sql')
    .replace('title: SQL checkpoint', 'title: Student SQL quiz')
    .replace('visibility: hidden', 'visibility: public')
    .replace('authors: [mhoffmann-wbs]', 'authors: [someone-else]');
  const github = await fakeGitHub(page, {});
  await signIn(page, SEED.instructor.email, `./#/quizzes/shared/${LZString.compressToEncodedURIComponent(source)}`);
  await page.getByRole('button', { name: 'Add to the library…' }).click();
  await expect(page.getByRole('status').filter({ hasText: "comes from a student's share link" })).toBeVisible();
  await expect(page.getByLabel('Visibility')).toHaveValue('hidden');
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  expect(github.recorded.trees[0]!.map((f) => f.path)).toEqual(['content/quizzes/student-sql-quiz.md']);
  const file = github.recorded.blobs[0]!;
  expect(file).toContain('visibility: hidden');
  expect(file).toContain(`authors: [${SEED.instructor.githubName}]`);
  expect(file).not.toContain('someone-else');
  expect(github.recorded.pulls[0]!.body).toContain('Started from a quiz a student shared as a link.');
});
