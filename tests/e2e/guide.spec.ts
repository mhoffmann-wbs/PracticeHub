import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { signIn } from './helpers';

test('the guide is open without an account and shows rendered examples', async ({ page }) => {
  await page.goto('./#/guide');
  await expect(page.getByRole('heading', { name: 'Guide', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('Guide · PracticeHub');
  await expect(page.getByRole('heading', { name: 'For students' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download as PDF' })).toHaveAttribute('href', '/PracticeHub/guide/practicehub-guide-students-en.pdf');
  await page.goto('./#/guide/students/print');
  await expect(page.getByRole('heading', { name: 'For students', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Getting started/, level: 2 })).toBeVisible();
  // The instructors' tutorial is only for instructors.
  await expect(page.getByRole('heading', { name: 'For instructors' })).toHaveCount(0);
  await page.goto('./#/guide/instructors/start');
  await expect(page.getByRole('heading', { name: 'Page not found', level: 1 })).toBeVisible();

  await page.goto('./#/guide/students/games');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).not.toBeEmpty();
  const english = await title.textContent();
  const board = page.locator('[data-example="quiz-board"]');
  await expect(board.getByRole('table')).toBeVisible();
  await expect(board.getByRole('columnheader', { name: 'SQL' })).toBeVisible();

  // Next page, through the pager.
  await page.getByRole('navigation', { name: 'Previous and next page' }).getByRole('link', { name: /flashcards/i }).click();
  await expect(page).toHaveURL(/#\/guide\/students\/flashcards$/);
  await expect(page.locator('[data-example="flashcard-back"]').getByRole('group')).toBeVisible();

  // The text and the examples follow the language.
  await page.goto('./#/guide/students/games');
  await page.getByRole('button', { name: 'Switch language to Deutsch' }).click();
  await expect(title).not.toHaveText(english ?? '');
  await expect(board.getByRole('columnheader', { name: 'Statistik' })).toBeVisible();
});

test('signed-in users reach the guide from the top bar', async ({ page }) => {
  await signIn(page, SEED.student.email);
  await page.goto('./');
  await page.getByRole('banner').getByRole('link', { name: 'Guide' }).click();
  await expect(page).toHaveURL(/#\/guide$/);
  await page.getByRole('link').filter({ hasText: /today/i }).first().click();
  await expect(page).toHaveURL(/#\/guide\/students\/today$/);
  await expect(page.locator('[data-example="today-stats"]')).toContainText('XP');
});

test('instructors also see their own tutorial', async ({ page }) => {
  await signIn(page, SEED.instructor.email);
  await page.goto('./#/guide');
  await expect(page.getByRole('heading', { name: 'For instructors' })).toBeVisible();
  await page.goto('./#/guide/instructors/start');
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Page not found');
});
