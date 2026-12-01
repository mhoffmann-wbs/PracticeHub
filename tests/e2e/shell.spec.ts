import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { signIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await signIn(page, SEED.student.email);
});

test('navigates between sections', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Welcome to PracticeHub' })).toBeVisible();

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
  await expect(page.getByRole('heading', { name: 'Welcome to PracticeHub' })).toBeVisible();
});

test('language and theme persist across reloads', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch language to Deutsch' }).click();
  await expect(page.getByRole('heading', { name: 'Willkommen bei PracticeHub' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  // system → light → dark
  await page.getByRole('button', { name: /^Design: System/ }).click();
  await page.getByRole('button', { name: /^Design: hell/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Willkommen bei PracticeHub' })).toBeVisible();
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
