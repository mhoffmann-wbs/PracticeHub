import { expect, test, type Page } from '@playwright/test';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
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

test('a quiz board: setup, picks, a steal, a wager tile and the final question', async ({ page: host, browser }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'Several browsers with a full game run once, on desktop');
  test.setTimeout(150_000);
  const batch = await newBatch('board');
  const stamp = Date.now() % 1e6;
  const [adaName, cleoName] = [`Ada ${stamp}`, `Cleo ${stamp}`];
  const ada = await browser.newPage();
  const cleo = await browser.newPage();
  await signUp(ada, uniqueEmail('board-ada'), adaName, batch.code);
  await signUp(cleo, uniqueEmail('board-cleo'), cleoName, batch.code);

  await signIn(host, SEED.instructor.email, './#/quizzes/board-practice');
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('radio', { name: /^Quiz board/ }).check();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  const controls = await host.context().newPage();
  await controls.goto(host.url().replace(/present$/, 'host'));
  for (const student of [ada, cleo]) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }

  // A 2×2 board: SQL and Python, easy to hard; the statistics question is left for the final.
  const setup = controls.getByRole('region', { name: 'Board' });
  await setup.getByLabel('Columns').selectOption('2');
  await setup.getByLabel('Rows').selectOption('2');
  await setup.getByRole('button', { name: 'Fill the board' }).click();
  await expect(setup.getByLabel('Name of column 1')).toHaveValue('SQL');
  await expect(setup.getByLabel('Final question')).toHaveValue('q-bf01');
  // Tapping two tiles swaps their questions (and back).
  const tile = (name: RegExp) => setup.getByRole('button', { name });
  await tile(/^100 Which clause sorts/).click();
  await tile(/^200 Which clause returns/).click();
  await expect(tile(/^100 Which clause returns/)).toBeVisible();
  await tile(/^100 Which clause returns/).click();
  await tile(/^200 Which clause sorts/).click();
  await expect(tile(/^100 Which clause sorts/)).toBeVisible();
  // The Python 200 tile becomes a wager tile.
  const wager = setup.locator('div', { has: controls.getByRole('button', { name: /200 Which keyword defines a function/ }) }).last().getByRole('checkbox', { name: 'Wager tile' });
  await wager.click();
  await expect(wager).toBeChecked();

  await controls.getByRole('button', { name: '2 teams' }).click();
  const teams = controls.getByRole('region', { name: 'Teams' });
  await teams.getByRole('combobox', { name: `Team of ${adaName}` }).selectOption({ label: 'Pandas' });
  await teams.getByRole('combobox', { name: `Team of ${cleoName}` }).selectOption({ label: 'Lambdas' });
  await expect(teams.getByRole('list', { name: 'Members of Lambdas' })).toContainText(cleoName);

  const next = (label: string) => host.getByRole('button', { name: label }).click();
  const scores = host.getByRole('list', { name: 'Team scores' });
  await next('Show the board');

  // Pandas pick SQL 100 and get it right.
  await expect(ada.getByText('Your team picks: tap a tile.')).toBeVisible();
  await expect(cleo.getByText('Pandas is picking a tile.')).toBeVisible();
  await ada.getByRole('button', { name: 'SQL for 100' }).click();
  await answer(ada, 'ORDER BY');
  await answer(cleo, 'GROUP BY');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('Pandas wins 100 points')).toBeVisible();
  await next('Continue');

  // Lambdas pick SQL 200 and miss it; Pandas steal half.
  await cleo.getByRole('button', { name: 'SQL for 200' }).click();
  await answer(ada, 'LIMIT');
  await answer(cleo, 'DISTINCT');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('Lambdas loses 200 points')).toBeVisible();
  await next('Continue');
  await ada.getByRole('button', { name: 'Steal for 100 points' }).click();
  await expect(host.getByText('Pandas stole +100')).toBeVisible();
  await expect(scores).toContainText('Pandas200');

  // Pandas find the wager tile and bet everything they may: their score, or the top tile (200).
  await ada.getByRole('button', { name: 'Python for 200' }).click();
  await expect(host.getByText('Pandas found a wager tile!')).toBeVisible();
  await expect(ada.getByLabel('Your team bets (100–200)')).toBeVisible();
  await ada.getByLabel(/Your team bets/).fill('200');
  await ada.getByRole('button', { name: 'Bet' }).click();
  await expect(host.getByText('Bet: 200')).toBeVisible();
  await next('Open the question');
  await answer(ada, 'def');
  await answer(cleo, 'func');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('Pandas wins 200 points')).toBeVisible();
  await next('Continue');

  // Lambdas play the last tile; then the final question, where everyone bets.
  await cleo.getByRole('button', { name: 'Python for 100' }).click();
  await answer(ada, 'len()');
  await answer(cleo, 'len()');
  await next('Close answers');
  await next('Show results');
  await next('Continue');
  await expect(host.getByText('Final question: every team bets')).toBeVisible();
  await ada.getByLabel(/Your team bets/).fill('400');
  await ada.getByRole('button', { name: 'Bet' }).click();
  await expect(ada.getByText('Bet: 400')).toBeVisible();
  await next('Open the question');
  await answer(ada, 'Median');
  await answer(cleo, 'Mean');
  await next('Close answers');
  await next('Show results');
  await next('Final results');
  // Pandas: 100 + 100 (steal) + 200 (wager) + 400 (final) = 800; Lambdas: −200 + 100.
  await expect(host.getByText('Pandas wins!')).toBeVisible();
  await expect(scores).toContainText('Pandas800');
  await expect(scores).toContainText('Lambdas-100');
  await expect(ada.getByText('Pandas won!')).toBeVisible();

  await Promise.all([ada, cleo, controls].map((page) => page.close()));
});

test('a tug of war: teams pull by their share of right answers, and a side that wins early ends the game', async ({ page: host, browser }) => {
  const batch = await newBatch('tug');
  const stamp = Date.now() % 1e6;
  const [adaName, bobName] = [`Ada ${stamp}`, `Bob ${stamp}`];
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('tug-ada'), adaName, batch.code);
  await signUp(bob, uniqueEmail('tug-bob'), bobName, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('radio', { name: /^Team race/ }).check();
  await dialog.getByRole('radio', { name: 'Tug of war (2 teams)' }).check();
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  const controls = await host.context().newPage();
  await controls.goto(host.url().replace(/present$/, 'host'));
  for (const student of [ada, bob]) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }
  // A tug of war has exactly two teams.
  await expect(controls.getByRole('button', { name: '3 teams' })).toHaveCount(0);
  await controls.getByRole('button', { name: '2 teams' }).click();
  const teams = controls.getByRole('region', { name: 'Teams' });
  await teams.getByRole('combobox', { name: `Team of ${adaName}` }).selectOption({ label: 'Pandas' });
  await teams.getByRole('combobox', { name: `Team of ${bobName}` }).selectOption({ label: 'Lambdas' });
  await expect(teams.getByRole('list', { name: 'Members of Lambdas' })).toContainText(bobName);

  const next = (label: string) => host.getByRole('button', { name: label }).click();
  await next('Start the quiz');
  // Three questions: the knot must move 2 towards a side. Ada is right twice, Bob wrong twice.
  await answer(ada, 'WHERE');
  await answer(bob, 'HAVING');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('The knot is 1 towards Pandas (2 wins).')).toBeVisible();
  await next('Next question');
  await answer(ada, 'HAVING');
  await answer(bob, 'WHERE');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('Pandas pulled the knot over!')).toBeVisible();
  await expect(bob.getByText('Pandas pulled the knot over!')).toBeVisible();
  // The third question is skipped.
  await next('Final results');
  await expect(host.getByText('Pandas wins!')).toBeVisible();
  await expect(ada.getByText('Pandas won!')).toBeVisible();

  await Promise.all([ada, bob, controls].map((page) => page.close()));
});

test('a boss fight: right answers hit the monster, and the class wins before the last question', async ({ page: host, browser }) => {
  const batch = await newBatch('boss');
  const stamp = Date.now() % 1e6;
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('boss-ada'), `Ada ${stamp}`, batch.code);
  await signUp(bob, uniqueEmail('boss-bob'), `Bob ${stamp}`, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('radio', { name: /^Boss fight/ }).check();
  // The quiz is about SQL: the Null Gremlin. No leaderboard in this mode.
  await expect(dialog.getByLabel('Monster', { exact: true })).toHaveValue('gremlin');
  await expect(dialog.getByRole('checkbox', { name: /Leaderboard/ })).toHaveCount(0);
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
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
  // Tuned for 2 players and 3 questions: 380 hit points; two right answers deal 200.
  await answer(ada, 'WHERE');
  await answer(bob, 'WHERE');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('200 damage (2 of 2 right)')).toBeVisible();
  await expect(host.getByText('180 of 380 hit points')).toBeVisible();
  await expect(ada.getByText('Your hits: 100 damage')).toBeVisible();
  await next('Next question');
  await answer(ada, 'HAVING');
  await answer(bob, 'HAVING');
  await next('Close answers');
  await next('Show results');
  await expect(host.getByText('The Null Gremlin is defeated!').first()).toBeVisible();
  await expect(bob.getByText('The Null Gremlin is defeated!')).toBeVisible();
  await next('Final results');
  await expect(ada.getByText('Your hits: 200 damage')).toBeVisible();

  await ada.close();
  await bob.close();
});

test('bingo: students tap answers on their own cards, "not on my card" counts, and a full row wins', async ({ page: host, browser }) => {
  const batch = await newBatch('bingo');
  const stamp = Date.now() % 1e6;
  const [adaName, bobName] = [`Ada ${stamp}`, `Bob ${stamp}`];
  const ada = await browser.newPage();
  const bob = await browser.newPage();
  await signUp(ada, uniqueEmail('bingo-ada'), adaName, batch.code);
  await signUp(bob, uniqueEmail('bingo-bob'), bobName, batch.code);

  await signIn(host, SEED.instructor.email, './#/quizzes/board-practice');
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('radio', { name: /^Bingo/ }).check();
  await dialog.getByRole('radio', { name: '4 × 4' }).check();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  const sessionId = host.url().match(/live\/([^/]+)\/present/)![1]!;
  for (const student of [ada, bob]) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }
  const uids = await asAdmin(async (db) => {
    const joined = (await getDocs(collection(db, 'liveSessions', sessionId, 'participants'))).docs.map((d) => d.data() as { uid: string; displayName: string });
    return { ada: joined.find((p) => p.displayName === adaName)!.uid, bob: joined.find((p) => p.displayName === bobName)!.uid };
  });

  // The host deals the cards; here they are replaced by known ones. Ada's first row holds the
  // answers to the first four questions; Bob's card doesn't have ORDER BY.
  await expect.poll(() => asAdmin(async (db) => (await getDocs(collection(db, 'liveSessions', sessionId, 'cards'))).size), { timeout: 15_000 }).toBe(2);
  const filler = Array.from({ length: 12 }, (_, i) => `x${i}`);
  await asAdmin(async (db) => {
    await setDoc(doc(db, 'liveSessions', sessionId, 'cards', uids.ada), { cells: ['ORDER BY', 'LIMIT', 'len()', 'def', ...filler], marked: [] });
    await setDoc(doc(db, 'liveSessions', sessionId, 'cards', uids.bob), { cells: ['GROUP BY', 'DISTINCT', 'size()', 'func', ...filler], marked: [] });
  });

  const next = (label: string) => host.getByRole('button', { name: label }).click();
  const tap = async (student: Page, text: string) => {
    await student.getByRole('group', { name: 'Your bingo card' }).getByRole('button', { name: text, exact: true }).click();
    await expect(student.getByText('Answer locked in')).toBeVisible();
  };
  await next('Start the quiz');
  // No options on the projector: the answers are on the cards.
  await expect(host.getByText('ORDER BY')).toHaveCount(0);
  await tap(ada, 'ORDER BY');
  await bob.getByRole('button', { name: 'Not on my card' }).click();
  await expect(bob.getByText('Answer locked in')).toBeVisible();
  await next('Close answers');
  await next('Show results');
  await expect(ada.getByText('You got it.')).toBeVisible();
  await expect(bob.getByText('You got it.')).toBeVisible();

  for (const [adaTap, bobTap] of [['LIMIT', 'DISTINCT'], ['len()', 'size()'], ['def', 'func']] as const) {
    await next('Next question');
    await tap(ada, adaTap);
    await tap(bob, bobTap);
    await next('Close answers');
    await next('Show results');
  }
  // Ada's first row is complete.
  await expect(host.getByText(`Bingo! ${adaName}`)).toBeVisible();
  await expect(ada.getByText('Bingo!', { exact: true })).toBeVisible();
  await expect(bob.getByText('Not this time.')).toBeVisible();

  await ada.close();
  await bob.close();
});
