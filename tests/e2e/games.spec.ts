import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { newBatch, signIn, signUp, uniqueEmail } from './helpers';

// Live games (docs/plan/27-game-foundation.md): teams, team answers by majority, team chat.

const QUIZ = SEED.hiddenQuiz;
const panelOf = (page: Page) => page.getByRole('complementary', { name: 'Chat and voice' });

async function answer(student: Page, option: string) {
  await student.getByRole('radio', { name: option, exact: true }).click();
  await student.getByRole('button', { name: 'Send answer' }).click();
  await expect(student.getByText('Answer locked in')).toBeVisible();
}

test('a team game: the host sets up two teams, teams answer by majority, chat in their own room, and the winners are told', async ({ page: host, browser }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'Five browsers with peer-to-peer rooms run once, on desktop');
  test.setTimeout(150_000);
  const batch = await newBatch('game');
  const stamp = Date.now() % 1e6;
  const names = ['Ada', 'Bob', 'Cleo', 'Dan'].map((n) => `${n} ${stamp}`) as [string, string, string, string];
  const students = await Promise.all(names.map(() => browser.newPage()));
  const [ada, bob, cleo, dan] = students as [Page, Page, Page, Page];
  await Promise.all(students.map((page, i) => signUp(page, uniqueEmail(`game-${i}`), names[i]!, batch.code)));

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('radio', { name: /^Teams/ }).check();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  const controls = await host.context().newPage();
  await controls.goto(host.url().replace(/present$/, 'host'));

  for (const student of students) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText('The teams will be made in a moment.')).toBeVisible();
  }
  await expect(controls.getByText('4 joined').first()).toBeVisible();

  // Two teams, then Ada and Bob in the first, Cleo and Dan in the second.
  await controls.getByRole('button', { name: '2 teams' }).click();
  const teams = controls.getByRole('region', { name: 'Teams' });
  const [first, second] = ['Pandas', 'Lambdas'];
  for (const [i, name] of names.entries()) {
    const select = teams.getByRole('combobox', { name: `Team of ${name}` });
    await select.selectOption({ label: i < 2 ? first : second });
    await expect(teams.getByRole('list', { name: `Members of ${i < 2 ? first : second}` })).toContainText(name);
  }
  await expect(ada.getByText('Your team:')).toContainText(first);
  await expect(cleo.getByText('Your team:')).toContainText(second);

  // Teammates chat in their own room; the other team doesn't see it.
  await panelOf(ada).getByRole('tab', { name: `Team ${first} (2)` }).click({ timeout: 30_000 });
  await panelOf(bob).getByRole('tab', { name: `Team ${first} (2)` }).click({ timeout: 30_000 });
  await panelOf(ada).getByRole('tabpanel').getByRole('textbox').fill('Let us pick WHERE');
  await panelOf(ada).getByRole('tabpanel').getByRole('button', { name: 'Send' }).click();
  await expect(panelOf(bob).getByRole('tabpanel').getByRole('log')).toContainText('Let us pick WHERE');
  await panelOf(cleo).getByRole('tab', { name: `Team ${second} (2)` }).click({ timeout: 30_000 });
  await expect(panelOf(cleo).getByRole('tabpanel')).not.toContainText('Let us pick WHERE');

  const next = (label: string) => host.getByRole('button', { name: label }).click();
  await next('Start the quiz');

  // While a question is open, students talk in their team's room.
  await expect(panelOf(ada).getByRole('radio', { name: `Team ${first}` })).toHaveAttribute('aria-checked', 'true');

  // Question 1: Pandas agree on the right answer; Lambdas are split (a tie is wrong).
  await answer(ada, 'WHERE');
  await expect(ada.getByText(/1 of 2 answered · most chose: WHERE/)).toBeVisible();
  await answer(bob, 'WHERE');
  await answer(cleo, 'WHERE');
  await answer(dan, 'HAVING');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByRole('list', { name: 'Team answers' })).toContainText('Tied');
  await expect(ada.getByText('Your team got it: +1,000')).toBeVisible();
  await expect(panelOf(ada).getByRole('radio', { name: 'Class' })).toHaveAttribute('aria-checked', 'true');
  await expect(dan.getByText('Your team was tied, so no points this time.')).toBeVisible();
  await expect(host.getByRole('list', { name: 'Team scores' }).getByRole('listitem').first()).toContainText(`${first}1,000`);

  // Question 2: only Lambdas are right. Question 3: only Pandas.
  await next('Next question');
  for (const [student, option] of [[ada, 'WHERE'], [bob, 'WHERE'], [cleo, 'HAVING'], [dan, 'HAVING']] as const) await answer(student, option);
  await next('Close answers');
  await next('Show results');
  await expect(cleo.getByText('Your team got it: +1,000')).toBeVisible();
  await next('Next question');
  for (const [student, option] of [[ada, 'COUNT(column)'], [bob, 'COUNT(column)'], [cleo, 'COUNT(*)'], [dan, 'COUNT(*)']] as const) await answer(student, option);
  await next('Close answers');
  await next('Show results');

  await next('Final results');
  await expect(host.getByText(`${first} wins!`)).toBeVisible();
  await expect(bob.getByText(`${first} won!`)).toBeVisible();
  await expect(dan.getByText(`${second} came 2. with 1,000 points.`)).toBeVisible();
  // Playing a team game to the end earns a badge (celebrated after "First quiz", one at a time).
  const celebration = ada.getByRole('status').filter({ hasText: 'Badge earned' });
  await expect(celebration).toBeVisible();
  if (!((await celebration.textContent()) ?? '').includes('Team player')) await celebration.getByRole('button', { name: 'Dismiss' }).click();
  await expect(celebration).toContainText('Team player');

  await next('End session');
  await ada.goto('./#/quizzes?tab=history');
  await ada.getByRole('link', { name: QUIZ.title }).click();
  await expect(ada.getByText(`${first} won!`)).toBeVisible();
  await host.goto(host.url().replace(/present$/, 'results'));
  await expect(host.getByRole('row', { name: new RegExp(names[2]) })).toContainText(second);

  await Promise.all([...students, controls].map((page) => page.close()));
});
