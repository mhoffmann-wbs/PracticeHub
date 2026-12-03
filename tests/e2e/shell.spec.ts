import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { expectNoOverflow, signIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await signIn(page, SEED.student.email);
});

test('navigates between sections', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Today', level: 1 })).toBeVisible();

  const nav = page.getByRole('navigation', { name: 'Main navigation' }).filter({ visible: true });
  for (const [label, hash] of [
    ['Quizzes', '#/quizzes'],
    ['Flashcards', '#/flashcards'],
    ['Warmups', '#/warmups'],
    ['Material', '#/material'],
  ] as const) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
    await expect(page.getByRole('heading', { name: label })).toBeVisible();
    await expect(page).toHaveTitle(`${label} · PracticeHub`);
  }

  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: 'Today', level: 1 })).toBeVisible();
});

test('pages fit the screen, also with wider fonts', async ({ page }) => {
  // Fonts on the CI runners are wider than on macOS; extra letter spacing makes up for it. Each
  // page waits for something from its loaded content, which comes after the heading.
  const pages: [string, (p: typeof page) => ReturnType<typeof page.getByRole>][] = [
    ['./#/', (p) => p.getByRole('heading', { name: 'Today', level: 1 })],
    ['./#/material/interactive-apps', (p) => p.getByRole('link', { name: 'StatLab101' })],
    ['./#/quizzes', (p) => p.getByRole('link', { name: 'Unsupervised learning and clustering' })],
    ['./#/quizzes/uml-clustering', (p) => p.getByRole('button', { name: 'Start' })],
    ['./#/flashcards/sql-basics', (p) => p.getByRole('button', { name: 'Browse' })],
    ['./#/warmups/sql-basics-warmup', (p) => p.getByRole('heading', { name: 'Cheap prints' })],
    ['./#/guide/students/quizzes', (p) => p.getByRole('heading', { name: 'Finding and starting a quiz' })],
  ];
  for (const [path, loaded] of pages) {
    await page.goto(path);
    await expect(loaded(page)).toBeVisible();
    await page.addStyleTag({ content: '* { letter-spacing: 2px !important; }' });
    await expectNoOverflow(page);
  }
});

test('language and theme persist across reloads', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch language to Deutsch' }).click();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  // system → light → dark
  await page.getByRole('button', { name: /^Design: System/ }).click();
  await page.getByRole('button', { name: /^Design: hell/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('unknown routes show the not-found page', async ({ page }) => {
  await page.goto('./#/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('the component gallery is not part of production builds', async ({ page }) => {
  await page.goto('./#/dev/ui');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
