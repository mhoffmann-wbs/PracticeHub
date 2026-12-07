import { expect, test, type Browser, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { newBatch, showResults, signIn } from './helpers';

// Public live sessions (step 39): visitors join from the link without an account.

const QUIZ = SEED.hiddenQuiz;
const avPanel = (page: Page) => page.locator('aside[aria-label="Chat and voice"]');

/** A visitor in a fresh browser (no account, nothing stored) joins from the link. */
async function visitor(browser: Browser, link: string, name: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Join the live quiz', level: 1 })).toBeVisible();
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByText("You're in!")).toBeVisible();
  return page;
}

test('visitors join a public session without an account; the host renames, removes and opens voice and video', async ({ page: host, browser }) => {
  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(dialog.getByText('Choose at least one batch, or make the session public.')).toBeVisible();
  await dialog.getByRole('checkbox', { name: /Public: anyone with the link can join/ }).check();
  await dialog.getByRole('checkbox', { name: /Speed points/ }).uncheck();
  await dialog.getByLabel('Seconds per question').fill('120');
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  await expect(host.getByText('Scan the code or open the link to join. No account needed.')).toBeVisible();
  const link = `./#/live/${/#\/live\/([^/]+)\/present$/.exec(host.url())![1]}`;

  const zoe = await visitor(browser, link, 'Zoe');
  const rude = await visitor(browser, link, 'Rude name');
  await expect(avPanel(zoe)).toHaveCount(0);

  // The host's controls: rename, remove, then open voice and video.
  await host.goto(`${link}/host`);
  const lobby = host.getByRole('region', { name: '2 joined' });
  await lobby.getByRole('button', { name: 'Rename Rude name' }).click();
  await host.getByRole('dialog').getByRole('textbox').fill('Kim');
  await host.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await expect(lobby.getByText('Kim')).toBeVisible();
  await lobby.getByRole('button', { name: 'Remove Kim' }).click();
  await host.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(host.getByRole('region', { name: '1 joined' })).toBeVisible();
  await expect(rude.getByRole('heading', { name: 'The host removed you from this session' })).toBeVisible();

  await expect(host.getByRole('heading', { name: 'Voice, video and chat are closed' })).toBeVisible();
  await host.getByRole('button', { name: 'Open voice, video and chat' }).click();
  await expect(avPanel(zoe)).toHaveCount(1);

  // Zoe answers like anyone else.
  await host.getByRole('button', { name: 'Start the quiz' }).click();
  await zoe.getByRole('radio', { name: 'WHERE', exact: true }).click();
  await zoe.getByRole('button', { name: 'Send answer' }).click();
  await expect(zoe.getByText('Answer locked in')).toBeVisible();
  await showResults(host);
  await expect(zoe.getByText('Correct', { exact: true })).toBeVisible();

  // Leaving deletes her: she is signed out and back at the start.
  await zoe.getByRole('button', { name: /^Account menu for Zoe/ }).click();
  await zoe.getByRole('menuitem', { name: 'Leave' }).click();
  await zoe.getByRole('dialog').getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(zoe.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await zoe.close();
  await rude.close();
});

test('a session for batches only refuses visitors', async ({ page: host, browser }) => {
  const batch = await newBatch('closed');
  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  const link = `./#/live/${/#\/live\/([^/]+)\/present$/.exec(host.url())![1]}`;

  const page = await (await browser.newContext()).newPage();
  await page.goto(link);
  await page.getByLabel('Your name').fill('Max');
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByText(/This live quiz isn't open to everyone/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible();
  await page.close();
});
