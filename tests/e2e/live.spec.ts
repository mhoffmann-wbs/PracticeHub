import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { newBatch, showResults, signIn, signUp, uniqueEmail } from './helpers';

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
  await expect(host.getByText(/Scan the code to join, or open PracticeHub/)).toBeVisible();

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
    await showResults(host);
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

  // The host deletes the session; Ada keeps her own result.
  await host.getByRole('button', { name: 'Delete' }).click();
  await host.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(host).toHaveURL(/#\/live$/);
  await ada.reload();
  await expect(ada.getByText('3 of 3 points')).toBeVisible();

  await ada.close();
  await bob.close();
});

test('each student plays in their language: answers in German and English count as one quiz', async ({ page: host, browser }) => {
  const batch = await newBatch('livelang');
  const stamp = Date.now() % 1e6;
  const names = { ada: `Ada ${stamp}`, bob: `Bob ${stamp}` };
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('lang-ada'), names.ada, batch.code);
  await signUp(bob, uniqueEmail('lang-bob'), names.bob, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);

  for (const student of [ada, bob]) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }
  // Ada switches to German; Bob stays in English (the UI language).
  const languages = ada.getByRole('group', { name: 'Language of the questions' });
  await expect(languages.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  await languages.getByRole('button', { name: 'Deutsch' }).click();
  await expect(languages.getByRole('button', { name: 'Deutsch' })).toHaveAttribute('aria-pressed', 'true');

  await host.getByRole('button', { name: 'Start the quiz' }).click();
  await expect(ada.getByRole('heading', { name: 'Welche Klausel filtert Zeilen, bevor sie gruppiert werden?' })).toBeVisible();
  await expect(bob.getByRole('heading', { name: 'Which clause filters rows before they are grouped?' })).toBeVisible();
  await answer(ada, 'WHERE-Klausel');
  await answer(bob, 'WHERE');
  await expect(host.getByText('2 of 2 answered')).toBeVisible();
  await showResults(host);
  await expect(host.getByText('2 of 2 answered · 100 % right')).toBeVisible();
  await expect(ada.getByText('Correct', { exact: true })).toBeVisible();
  await expect(bob.getByText('Correct', { exact: true })).toBeVisible();

  // Switching back mid-session shows the same question in English.
  await languages.getByRole('button', { name: 'English' }).click();
  await expect(ada.getByRole('heading', { name: 'Which clause filters rows before they are grouped?' })).toBeVisible();

  await host.getByRole('button', { name: 'Next question' }).click();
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

test('confidence bets: students bet before the options, points follow the bet, and calibration shows in history and results', async ({ page: host, browser }) => {
  const batch = await newBatch('bets');
  const stamp = Date.now() % 1e6;
  const names = { ada: `Ada ${stamp}`, bob: `Bob ${stamp}` };
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('bets-ada'), names.ada, batch.code);
  await signUp(bob, uniqueEmail('bets-bob'), names.bob, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
  await dialog.getByRole('checkbox', { name: /Confidence bets/ }).check();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  for (const student of [ada, bob]) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }
  const next = (label: string) => host.getByRole('button', { name: label }).click();
  await next('Start the quiz');

  // The options appear only after the bet.
  await expect(ada.getByRole('heading', { name: 'How sure are you?' })).toBeVisible();
  await expect(ada.getByRole('radio', { name: 'WHERE', exact: true })).toHaveCount(0);
  await ada.getByRole('button', { name: 'Certain ×3' }).click();
  await answer(ada, 'WHERE');
  await expect(ada.getByText('Your bet: Certain (×3)')).toBeVisible();
  await bob.getByRole('button', { name: 'Certain ×3' }).click();
  await answer(bob, 'HAVING');
  await showResults(host);
  await expect(host.getByText('Certain: right 1 of 2 times')).toBeVisible();
  await expect(ada.getByText('3,000 points in total · place 1')).toBeVisible();
  await expect(bob.getByText('-2,000 points in total · place 2')).toBeVisible();

  // The other questions: low bets.
  for (const [question, adaAnswer] of [['Which clause filters groups', 'HAVING'], ['Which aggregate counts only non-NULL', 'COUNT(column)']] as const) {
    await next('Next question');
    for (const student of [ada, bob]) {
      await student.getByRole('button', { name: 'Guessing ×1' }).click();
      await answer(student, adaAnswer);
    }
    await expect(host.getByRole('heading', { name: new RegExp(question) })).toBeVisible();
    await showResults(host);
  }
  await next('Final results');
  await next('End session');

  await bob.goto('./#/quizzes?tab=history');
  await expect(bob.getByRole('region', { name: 'How well you know what you know' })).toContainText('When you were certain, you were right 0 of 1 time.');
  await host.goto(host.url().replace(/present$/, 'results'));
  await expect(host.getByRole('row', { name: new RegExp(names.ada) })).toContainText('×3 1/1 · ×1 2/2');

  await ada.close();
  await bob.close();
});
