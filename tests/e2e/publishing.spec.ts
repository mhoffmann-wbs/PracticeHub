import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn } from './helpers';

// The fake GitHub serves the test content under the repository paths the catalog points to.
const QUIZ_FILE = 'content/quizzes/uml-clustering.md';
const quizText = () => readFileSync('tests/fixtures/content/quizzes/uml-clustering.md', 'utf8');
// The quiz's image, so the editor finds it on main.
const IMAGE_FILE = 'content/quizzes/images/uml-clustering/clusters.svg';
const quizFiles = () => ({ [QUIZ_FILE]: quizText(), [IMAGE_FILE]: readFileSync('tests/fixtures/content/quizzes/images/uml-clustering/clusters.svg', 'utf8') });

test('an instructor edits a library quiz and publishes a minimal pull request', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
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
  expect(github.recorded.pulls[0]!.head).toMatch(/^content\/quiz-uml-clustering-\d{8}-\d{4}-[0-9a-z]{4}$/);
  expect(github.recorded.pulls[0]!.body).toContain('Quiz details changed');
  expect(github.recorded.pulls[0]!.body).toContain(`Published from PracticeHub by @${SEED.instructor.githubName}.`);
});

test('an edited option keeps its id, so answers given to it still count', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  const option = page.getByLabel('Option 1', { exact: true }).first();
  await expect(option).toHaveValue('Clustering data into groups');
  await option.fill('Clustering data into similar groups');
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.blobs[0]).toMatch(/^- \[x\] Clustering data into similar groups \{#o-[a-z0-9]{6}\}$/m);
});

test('a hidden question is published with .hidden and tagged in the editor', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  const question = page.locator('#edit-q-l9em');
  await question.getByRole('checkbox', { name: 'Hide from students (only instructors see this question)' }).check();
  await expect(question.getByText('Hidden from students')).toBeVisible();
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.blobs[0]).toContain('{#q-l9em .multi .hidden}');
});

test('a change on GitHub meanwhile is shown instead of being overwritten', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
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

test('adding an image to a library quiz publishes it with the quiz', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  const images = page.getByRole('region', { name: 'Images' });
  await expect(images.getByText('images/clusters.svg')).toBeVisible();
  await images.locator('input[type=file]').setInputFiles({ name: 'Venn Diagram.PNG', mimeType: 'image/png', buffer: readFileSync('public/icons/icon-192.png') });
  await expect(images.getByText('images/venn-diagram.png')).toBeVisible();

  // A question can't show an image the quiz doesn't have.
  const body = page.getByLabel('More text or code (optional)').nth(1);
  await body.fill('![Missing](images/missing.png)');
  await page.getByRole('button', { name: 'Publish…' }).click();
  await expect(page.getByText(/image "images\/missing.png" not found/)).toBeVisible();
  await body.fill('![Venn](images/venn-diagram.png)');

  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]!.map((f) => f.path)).toEqual([QUIZ_FILE, 'content/quizzes/images/uml-clustering/venn-diagram.png']);
  expect(github.recorded.encodings).toContain('base64');
  expect(github.recorded.blobs.join('\n')).toContain('![Venn](images/venn-diagram.png)');
  expect(github.recorded.pulls[0]!.body).toContain('New image(s): venn-diagram.png.');
});

test('copying a library quiz starts a new quiz with its questions and images', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Copy', exact: true }).click();

  const title = page.getByLabel('Title', { exact: true });
  await expect(title).toHaveValue('Copy of Unsupervised learning and clustering');
  await expect(page.getByRole('region', { name: 'Images' }).getByText('images/clusters.svg')).toBeVisible();
  await title.fill('Clustering practice');
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  expect(github.recorded.trees[0]!.map((f) => f.path)).toEqual(['content/quizzes/clustering-practice.md', 'content/quizzes/images/clustering-practice/clusters.svg']);
  const file = github.recorded.blobs.find((b) => b.startsWith('---'))!;
  expect(file).toContain('id: clustering-practice');
  expect(file).toContain(`authors: [${SEED.instructor.githubName}]`);
  expect(file.split('\n').filter((l) => l.startsWith('## ')).length).toBe(quizText().split('\n').filter((l) => l.startsWith('## ')).length);
  expect(github.recorded.pulls[0]!.body).toContain('Started from a copy of uml-clustering.');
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

test('deleting a library quiz removes its files and images and lists it in deleted.yml', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles());
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Delete' }).click();

  const dialog = page.getByRole('dialog', { name: 'Delete “Unsupervised learning and clustering”' });
  await expect(dialog.getByText('Nothing changes until it is merged.', { exact: false })).toBeVisible();
  await expect(dialog.getByLabel('Title of the pull request')).toHaveValue('Delete quiz: Unsupervised learning and clustering');
  await dialog.getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  expect(github.recorded.trees).toEqual([[{ path: IMAGE_FILE, sha: null }, { path: QUIZ_FILE, sha: null }, { path: 'content/deleted.yml', sha: 'blob-1' }]]);
  expect(github.recorded.blobs[0]).toMatch(/^# Items deleted/);
  expect(github.recorded.blobs[0]).toMatch(/\n- key: quiz:uml-clustering\n {2}title: Unsupervised learning and clustering\n {2}deleted: \d{4}-\d{2}-\d{2}\n$/);
  expect(github.recorded.pulls[0]!.head).toMatch(/^content\/delete-quiz-uml-clustering-\d{8}-\d{4}-[0-9a-z]{4}$/);
  expect(github.recorded.pulls[0]!.body).toContain('Deleted quiz `uml-clustering`');
});

test('deleting an original quiz takes its translations along', async ({ page }) => {
  const github = await fakeGitHub(page, { 'content/quizzes/sql-checkpoint.md': 'q', 'content/quizzes/sql-checkpoint-de.md': 'q' });
  await signIn(page, SEED.instructor.email, './#/quizzes/sql-checkpoint');
  await page.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Its translation goes too:')).toBeVisible();
  await dialog.getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]!.map((f) => f.path)).toEqual(['content/quizzes/sql-checkpoint-de.md', 'content/quizzes/sql-checkpoint.md', 'content/deleted.yml']);
});

test('editing needs a GitHub connection; students see no publishing tools', async ({ page, browser }) => {
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await expect(page.getByRole('button', { name: 'Connect GitHub' })).toBeVisible();

  const student = await browser.newPage();
  await signIn(student, SEED.student.email, './#/quizzes/uml-clustering');
  await expect(student.getByRole('button', { name: 'Start' })).toBeVisible();
  await expect(student.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await expect(student.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  await expect(student.getByRole('link', { name: 'Publishing' })).toHaveCount(0);
  await student.goto('./#/publishing');
  await expect(student.getByRole('heading', { name: 'For instructors only' })).toBeVisible();
  await student.close();
});

test('without write access, an instructor publishes from a fork', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles(), { canWrite: false });
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await page.getByLabel('Title', { exact: true }).fill('Forked title');
  await page.getByRole('button', { name: 'Publish…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Publish as pull request' });
  await expect(dialog.getByText(`The GitHub account ${SEED.instructor.githubName} can't publish to the repository directly.`)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Create pull request' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Publish from my fork' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  await expect(page.getByText('It comes from your fork of the repository')).toBeVisible();
  expect(github.recorded.forks).toBe(1);
  expect(github.recorded.forkWrites).toEqual(['/git/blobs', '/git/trees', '/git/commits', '/git/refs']);
  expect(github.recorded.pulls[0]!.head).toMatch(new RegExp(`^${SEED.instructor.githubName}:content/quiz-uml-clustering-`));
});

test('without write access, an instructor asks for access and publishes directly once it is granted', async ({ page }) => {
  const github = await fakeGitHub(page, quizFiles(), { canWrite: false });
  await signIn(page, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await page.getByLabel('Title', { exact: true }).fill('Access title');
  await page.getByRole('button', { name: 'Publish…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Publish as pull request' });
  await dialog.getByRole('button', { name: 'Get access' }).click();
  await expect(dialog.getByText('Your request is open on GitHub.')).toBeVisible();
  expect(github.recorded.issues).toEqual([expect.objectContaining({ title: `Access request: @${SEED.instructor.githubName}` })]);

  github.grantAccess();
  await dialog.getByRole('button', { name: 'Check now' }).click();
  await expect(dialog.getByText('You have access now.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.forks).toBe(0);
  expect(github.recorded.pulls[0]!.head).toMatch(/^content\//);
});

test('changes downloaded as a zip are published by someone with access from the Publishing page', async ({ browser }, testInfo) => {
  const author = await browser.newPage();
  await fakeGitHub(author, quizFiles(), { canWrite: false });
  await signIn(author, SEED.instructor.email, './#/quizzes/uml-clustering/edit');
  await author.getByLabel('Title', { exact: true }).fill('Zipped title');
  await author.getByRole('button', { name: 'Publish…' }).click();
  const download = author.waitForEvent('download');
  await author.getByRole('dialog').getByRole('button', { name: 'Download as zip' }).click();
  const file = testInfo.outputPath('changes.zip');
  await (await download).saveAs(file);
  await expect(author.getByText('Send the file to the repository owner.')).toBeVisible();
  await author.close();

  const owner = await browser.newPage();
  const github = await fakeGitHub(owner, quizFiles());
  await signIn(owner, SEED.instructor.email, './#/publishing');
  const card = owner.getByRole('region', { name: "Publish a colleague's changes" });
  await card.getByLabel('Zip file').setInputFiles(file);
  await expect(card.getByText(QUIZ_FILE)).toBeVisible();
  await expect(card.getByText(`Prepared by @${SEED.instructor.githubName}`)).toBeVisible();
  await card.getByRole('button', { name: 'Open pull request' }).click();
  await expect(card.getByText('Pull request #42 is open.')).toBeVisible();
  expect(github.recorded.blobs[0]).toContain('title: Zipped title');
  expect(github.recorded.pulls[0]!.body).toContain(`Prepared by @${SEED.instructor.githubName} in PracticeHub`);
  await owner.close();
});
