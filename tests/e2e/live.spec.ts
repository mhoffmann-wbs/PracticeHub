import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { newBatch, signIn, signUp, uniqueEmail } from './helpers';

const QUIZ = SEED.hiddenQuiz;

/** Picks an option and sends it, then waits until it's locked in. */
async function answer(student: Page, option: string) {
  await student.getByRole('radio', { name: option, exact: true }).click();
  await student.getByRole('button', { name: 'Send answer' }).click();
  await expect(student.getByText('Answer locked in')).toBeVisible();
}

test('a live quiz with a host and two students: answers, results, leaderboard and history', async ({ page: host, browser }) => {
  const batch = await newBatch('live');
  const stamp = Date.now() % 1e6;
  const names = { ada: `Ada ${stamp}`, bob: `Bob ${stamp}` };
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('live-ada'), names.ada, batch.code);
  await signUp(bob, uniqueEmail('live-bob'), names.bob, batch.code);

  // The host starts a session for the batch, without speed points so the totals are fixed.
  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  await expect(host.getByText(/Open PracticeHub and sign in/)).toBeVisible();

  // Both students see the banner and join with one click.
  for (const student of [ada, bob]) {
    await student.goto('./#/');
    const banner = student.getByRole('status').filter({ hasText: 'Live now:' });
    await expect(banner).toContainText(QUIZ.title);
    await banner.getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }
  await expect(host.getByText('2 joined').first()).toBeVisible();
  await expect(host.getByRole('listitem').filter({ hasText: names.ada })).toBeVisible();

  const next = (label: string) => host.getByRole('button', { name: label }).click();
  await next('Start the quiz');

  // Three questions: Ada gets all right, Bob only the last.
  const plan: [string, string, string][] = [
    ['Which clause filters rows before they are grouped?', 'WHERE', 'HAVING'],
    ['Which clause filters groups after aggregation?', 'HAVING', 'WHERE'],
    ['Which aggregate counts only non-NULL values of a column?', 'COUNT(column)', 'COUNT(column)'],
  ];
  for (const [i, [question, adaAnswer, bobAnswer]] of plan.entries()) {
    await expect(host.getByRole('heading', { name: question })).toBeVisible();
    await expect(host.getByRole('timer')).toBeVisible();
    await answer(ada, adaAnswer);
    await answer(bob, bobAnswer);
    await expect(host.getByText('2 of 2 answered')).toBeVisible();
    await next('Close answers');
    await expect(host.getByText("Time's up")).toBeVisible();
    await next('Show results');
    await expect(host.getByText(/2 of 2 answered · \d+ % right/)).toBeVisible();
    // Each student sees whether they were right, their points and the group's answers.
    await expect(ada.getByText('Correct', { exact: true })).toBeVisible();
    await expect(ada.getByText(`${i + 1},000 points in total · place 1`)).toBeVisible();
    await expect(bob.getByText('How everyone answered')).toBeVisible();
    if (i < plan.length - 1) await next('Next question');
  }

  await next('Final results');
  const podium = host.getByRole('list', { name: 'Podium' });
  await expect(podium.getByRole('listitem').filter({ hasText: names.ada })).toContainText('3,000 points');
  await expect(podium.getByRole('listitem').filter({ hasText: names.bob })).toContainText('1,000 points');
  await expect(ada.getByText('3,000 points in total · place 1')).toBeVisible();
  await expect(bob.getByText('1,000 points in total · place 2')).toBeVisible();

  await next('End session');
  await expect(host.getByRole('heading', { name: 'This session has ended' })).toBeVisible();
  await expect(ada.getByRole('heading', { name: 'This session has ended' })).toBeVisible();
  await expect(ada.getByRole('status').filter({ hasText: 'Live now:' })).toHaveCount(0);

  // Ada finds the session in her history, with her answers and how the group answered.
  await ada.goto('./#/quizzes?tab=history');
  await ada.getByRole('link', { name: QUIZ.title }).click();
  await expect(ada.getByText('3 of 3 points')).toBeVisible();
  await expect(ada.getByText('3,000 points in total · place 1')).toBeVisible();
  await expect(ada.getByText('Answered by 2 of 2').first()).toBeVisible();

  // The instructor's results: both re-scored from their answers.
  await host.goto(host.url().replace(/present$/, 'results'));
  await expect(host.getByRole('row', { name: new RegExp(names.ada) })).toContainText('3 / 3 (100 %)');
  await expect(host.getByRole('row', { name: new RegExp(names.bob) })).toContainText('1 / 3 (33 %)');

  await ada.close();
  await bob.close();
});

test('a student whose page loaded before the quiz was published still joins', async ({ page: host, browser }) => {
  const batch = await newBatch('live');
  const student = await browser.newPage();
  // The first catalog this tab gets doesn't list the quiz yet, as if it was published later.
  let catalogFetches = 0;
  await student.route('**/content/catalog.json*', async (route) => {
    catalogFetches++;
    if (catalogFetches > 1) return route.continue();
    const response = await route.fetch();
    const catalog = (await response.json()) as { version: string; entries: { key: string }[] };
    await route.fulfill({ response, json: { ...catalog, version: `${catalog.version}-old`, entries: catalog.entries.filter((e) => e.key !== `quiz:${QUIZ.id}`) } });
  });
  await signUp(student, uniqueEmail('live-late'), `Late ${Date.now() % 1e6}`, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);

  // Without reloading: the banner leads to the session, which fetches the catalog again.
  const banner = student.getByRole('status').filter({ hasText: 'Live now:' });
  await banner.getByRole('link', { name: 'Join' }).click();
  await expect(student.getByText("You're in!")).toBeVisible();
  expect(catalogFetches).toBe(2);
  await expect(host.getByText('1 joined').first()).toBeVisible();
  await student.close();
});
