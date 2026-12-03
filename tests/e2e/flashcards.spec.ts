import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { loadSqlJs } from '../../scripts/datasets';
import { SEED } from '../../scripts/emulatorSeed';
import { fakeGitHub } from './github';
import { signIn, signUp, uniqueEmail } from './helpers';

const PACK_DIR = 'tests/fixtures/content/flashcards/sql-basics';

/** Shows the answer with the keyboard and rates the card. */
async function rate(page: Page, front: string, rating: 'Again' | 'Hard' | 'Good' | 'Easy') {
  const card = page.getByRole('region', { name: 'Flashcard' });
  await expect(card).toContainText(front);
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: new RegExp(`^${rating}`) }).click();
}

test('studying a library pack: subtopics, daily limit, ratings saved across reloads', async ({ page }) => {
  // A new student, so the review state starts empty.
  await signUp(page, uniqueEmail('cards'), 'Carla');
  await page.goto('./#/flashcards');
  await page.getByRole('link', { name: 'SQL basics' }).click();
  await expect(page.getByRole('heading', { name: 'SQL basics', level: 1 })).toBeVisible();
  await expect(page.getByText('0 of 4 cards learned')).toBeVisible();
  // Three new cards a day for this pack; without "Grouping" only its two cards.
  await expect(page.getByRole('button', { name: 'Study (3 cards)' })).toBeVisible();
  await page.getByRole('checkbox', { name: /Grouping/ }).uncheck();
  await expect(page.getByRole('button', { name: 'Study (2 cards)' })).toBeVisible();
  await page.getByRole('checkbox', { name: /Grouping/ }).check();

  await page.getByRole('button', { name: 'Study (3 cards)' }).click();
  await rate(page, 'Which clause filters rows before grouping?', 'Easy');
  // Reloading resumes the queue where it was.
  await page.reload();
  await rate(page, 'Which operator matches a pattern?', 'Good');
  await rate(page, 'Which clause filters groups?', 'Easy');
  // "Good" on a new card brings it back within the session, after the new ones.
  await rate(page, 'Which operator matches a pattern?', 'Easy');
  await expect(page.getByText('All done for now')).toBeVisible();

  await page.reload();
  await expect(page.getByText('All done for now')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the pack' }).first().click();
  await expect(page.getByText(/started 3 new cards today/)).toBeVisible();

  // Browsing shows every card, also the one not studied yet.
  await page.getByRole('button', { name: 'Browse' }).click();
  await expect(page.getByText('Card 1 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'I know this' }).click();
  await page.getByRole('checkbox', { name: 'Hide cards I know' }).check();
  await expect(page.getByText('Card 1 of 3')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Front of the card' })).toContainText('Which operator matches a pattern?');
});

test('a pack shows its images, also when browsing', async ({ page }) => {
  await signIn(page, SEED.student.email, './#/flashcards/sql-basics');
  await page.getByRole('button', { name: 'Browse' }).click();
  await expect(page.getByRole('region', { name: 'Front of the card' })).toContainText('Which clause filters rows before grouping?');
  // The button, not Space: browsing ignores keys while a button has focus, and the Browse button may still have it.
  await page.getByRole('button', { name: 'Show back' }).click();
  const image = page.getByRole('img', { name: 'Rows filtered by WHERE' });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0);
});

test('a pack lists its cards with their answers, per subtopic or all of them', async ({ page }) => {
  await signIn(page, SEED.student.email, './#/flashcards/sql-basics');
  await page.getByRole('button', { name: 'Cards of Grouping' }).click();
  await expect(page.getByRole('heading', { name: 'Grouping', level: 1 })).toBeVisible();
  const cards = page.getByRole('main').getByRole('listitem');
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText('Which clause filters groups?');
  await expect(page.getByText('HAVING, after the aggregation.')).toBeVisible();
  // Without answers, each opens on its own.
  await page.getByRole('checkbox', { name: 'Show answers' }).uncheck();
  await expect(page.getByText('HAVING, after the aggregation.')).toBeHidden();
  await cards.first().getByText('Show answer').click();
  await expect(page.getByText('HAVING, after the aggregation.')).toBeVisible();

  await page.getByRole('button', { name: 'Back to the pack' }).click();
  await page.getByRole('button', { name: 'All cards' }).click();
  await expect(page.getByRole('heading', { name: 'SQL basics', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Filtering rows/, level: 2 })).toBeVisible();
  await expect(cards).toHaveCount(4);
});

test('a pack exports to Anki: notes in a deck per subtopic, with the images', async ({ page }) => {
  await signIn(page, SEED.student.email, './#/flashcards/sql-basics');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export for Anki' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('sql-basics.apkg');
  const files = unzipSync(new Uint8Array(readFileSync(await file.path())));
  expect(JSON.parse(strFromU8(files.media!))).toEqual({ 0: 'sql-basics-where.svg' });
  const SQL = await loadSqlJs();
  const db = new SQL.Database(files['collection.anki2']);
  const notes = db.exec('SELECT sfld FROM notes ORDER BY id')[0]!.values.flat();
  expect(notes).toContain('Which clause filters rows before grouping?');
  expect(notes).toHaveLength(4);
  const decks = Object.values(JSON.parse(String(db.exec('SELECT decks FROM col')[0]!.values[0]![0])) as Record<string, { name: string }>).map((d) => d.name);
  expect(decks).toEqual(expect.arrayContaining(['PracticeHub::SQL basics::Queries::Filtering rows', 'PracticeHub::SQL basics::Queries::Grouping']));
  db.close();
});

test('importing prep-app JSON into my own packs', async ({ page }) => {
  await signIn(page, SEED.student.email, './#/flashcards/import');
  await page.getByLabel('Pack title').fill('Cloud concepts');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/flashcards/clf-c02-1.1.json');
  await expect(page.getByText('12 cards in 3 subtopics.')).toBeVisible();
  await page.getByRole('button', { name: 'Save to my packs' }).click();

  await expect(page.getByRole('heading', { name: 'Cloud concepts', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Study (12 cards)' })).toBeVisible();
  await page.getByRole('button', { name: 'Study (12 cards)' }).click();
  await rate(page, 'Name the six advantages of cloud computing', 'Easy');
  await page.goto('./#/flashcards?tab=mine');
  await expect(page.getByRole('link', { name: 'Cloud concepts' })).toBeVisible();
  await page.getByRole('link', { name: 'Cloud concepts' }).click();
  await expect(page.getByRole('button', { name: 'Study (11 cards)' })).toBeVisible();
});

test('an instructor imports a flashcard web page and publishes it as a hidden library pack', async ({ page }) => {
  const github = await fakeGitHub(page, {});
  await signIn(page, SEED.instructor.email, './#/flashcards/import');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/flashcards/tableau-excerpt.html');
  await expect(page.getByText('7 cards in 3 subtopics.')).toBeVisible();
  await page.getByRole('button', { name: 'Edit and publish to the library' }).click();

  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Tableau Desktop Foundations Flashcards');
  await expect(page.getByLabel('Visibility')).toHaveValue('hidden');
  await page.getByRole('checkbox', { name: 'Data Analytics' }).check();
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  const dir = 'content/flashcards/tableau-desktop-foundations-flashcards';
  expect(github.recorded.trees[0]!.map((f) => f.path).sort()).toEqual([`${dir}/conn.md`, `${dir}/exam.md`, `${dir}/pack.md`, `${dir}/ui.md`]);
  expect(github.recorded.blobs.find((b) => b.includes('subtopics:'))).toContain('visibility: hidden');
});

test('editing a library pack publishes only the changed file', async ({ page }) => {
  const files = Object.fromEntries(['pack.md', 'filtering.md', 'grouping.md', 'images/where.svg'].map((f) => [`content/flashcards/sql-basics/${f}`, readFileSync(`${PACK_DIR}/${f}`, 'utf8')]));
  const github = await fakeGitHub(page, files);
  await signIn(page, SEED.instructor.email, './#/flashcards/sql-basics');
  await page.getByRole('button', { name: 'Edit' }).click();
  const back = page.getByLabel('Card 2: back').first();
  await expect(back).toHaveValue('`LIKE`, with `%` for any characters and `_` for one.');
  await back.fill('`LIKE`: `%` stands for any characters, `_` for exactly one.');
  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();

  // pack.md changes too: the instructor is added to the authors.
  expect(github.recorded.trees[0]!.map((f) => f.path).sort()).toEqual(['content/flashcards/sql-basics/filtering.md', 'content/flashcards/sql-basics/pack.md']);
  expect(github.recorded.blobs.join('\n')).toContain('`LIKE`: `%` stands for any characters');
});

test('adding an image to a library pack publishes it with the cards', async ({ page }) => {
  const files = Object.fromEntries(['pack.md', 'filtering.md', 'grouping.md', 'images/where.svg'].map((f) => [`content/flashcards/sql-basics/${f}`, readFileSync(`${PACK_DIR}/${f}`, 'utf8')]));
  const github = await fakeGitHub(page, files);
  await signIn(page, SEED.instructor.email, './#/flashcards/sql-basics/edit');
  const images = page.getByRole('region', { name: 'Images' });
  await expect(images.getByText('images/where.svg')).toBeVisible();
  await images.locator('input[type=file]').setInputFiles({ name: 'Group By.PNG', mimeType: 'image/png', buffer: readFileSync('public/icons/icon-192.png') });
  await expect(images.getByText('images/group-by.png')).toBeVisible();

  // A card that shows it; the preview finds the new image.
  const back = page.getByLabel('Card 1: back').nth(1);
  await back.fill(`${await back.inputValue()}\n\n![Groups](images/group-by.png)`);
  await page.getByRole('checkbox', { name: 'Show preview' }).check();
  await expect.poll(() => page.getByRole('img', { name: 'Groups' }).evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0);

  // A card can't show an image the pack doesn't have.
  await back.fill(`${await back.inputValue()}\n\n![Missing](images/missing.png)`);
  await page.getByRole('button', { name: 'Publish…' }).click();
  await expect(page.getByText(/image "images\/missing.png" not found/)).toBeVisible();
  await back.fill((await back.inputValue()).replace('\n\n![Missing](images/missing.png)', ''));

  await page.getByRole('button', { name: 'Publish…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create pull request' }).click();
  await expect(page.getByText('Pull request #42 is open on GitHub.')).toBeVisible();
  expect(github.recorded.trees[0]!.map((f) => f.path).sort()).toEqual([
    'content/flashcards/sql-basics/grouping.md',
    'content/flashcards/sql-basics/images/group-by.png',
    'content/flashcards/sql-basics/pack.md',
  ]);
  expect(github.recorded.encodings).toContain('base64');
  expect(github.recorded.pulls[0]!.body).toContain('New image(s): group-by.png.');
});

test('importing a GitHub folder of prep-app JSON, one subtopic per task', async ({ page }) => {
  // GitHub's API lists the folder; the files come from raw.githubusercontent.com.
  const json = readFileSync('tests/fixtures/flashcards/clf-c02-1.1.json', 'utf8');
  await page.route('https://api.github.com/repos/someone/exam_prep/contents/src/content/flashcards?ref=main', (route) =>
    route.fulfill({
      json: ['1.1.json', '1.2.json', 'index.ts'].map((name) => ({ name, type: 'file', download_url: `https://raw.githubusercontent.com/someone/exam_prep/main/src/content/flashcards/${name}` })),
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  );
  // The source changes later in the test.
  let source = json;
  await page.route('https://raw.githubusercontent.com/someone/exam_prep/main/src/content/flashcards/*.json', (route) =>
    route.fulfill({ body: route.request().url().endsWith('1.1.json') ? source : source.replaceAll('"1.1', '"1.2'), headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  // The app's blueprint, beside the folder, names the subtopics.
  await page.route('https://raw.githubusercontent.com/someone/exam_prep/main/src/content/blueprint.ts', (route) =>
    route.fulfill({
      body: "export const DOMAINS = [{ id: '1', title: 'Cloud Concepts' }]\nexport const TASKS = [task('1.1', 'Define the benefits of the AWS Cloud.', [])]",
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  );
  await signIn(page, SEED.student.email, './#/flashcards/import');
  await page.getByLabel('Or load from a link').fill('https://github.com/someone/exam_prep/tree/main/src/content/flashcards');
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.getByText('24 cards in 6 subtopics.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'exam prep', level: 2 })).toBeVisible();
  await page.getByRole('radio', { name: /One per task/ }).check();
  await expect(page.getByText('24 cards in 2 subtopics.')).toBeVisible();
  await expect(page.getByText(/The link is kept with the pack/)).toBeVisible();
  await page.getByRole('button', { name: 'Save to my packs' }).click();
  await expect(page.getByText('1.1 Define the benefits of the AWS Cloud')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Source' })).toHaveAttribute('href', 'https://github.com/someone/exam_prep/tree/main/src/content/flashcards');

  // Checking the source: nothing new, then one card changed there.
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Check for changes' }).click();
  await expect(page.getByText('Up to date: the pack has everything the source has.')).toBeVisible();
  source = json.replace('Learn them as a set', 'Learn all six as a set');
  await page.getByRole('button', { name: 'Check for changes' }).click();
  // The card changed in both files (1.2.json is made from the same text).
  await expect(page.getByText('2 changes in the source.', { exact: false })).toBeVisible();
  await page.getByRole('checkbox', { name: /^Changed in 1\.2: / }).uncheck();
  await expect(page.getByRole('checkbox', { name: /^Changed in 1\.1 Define the benefits of the AWS Cloud: Name the six advantages/ })).toBeChecked();
  await page.getByRole('button', { name: 'Pull 1 change' }).click();
  await expect(page.getByText('1 change pulled.', { exact: false })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Card 1: back' }).first()).toHaveValue(/Learn all six as a set/);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  // Saved: back on the pack (20 is the daily limit of new cards).
  await expect(page.getByRole('heading', { name: 'exam prep', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Study (20 cards)' })).toBeVisible();
});
