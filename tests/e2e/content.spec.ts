import { expect, test } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { signIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await signIn(page, SEED.student.email);
});

test('material list, filters and a material page with link cards and contents', async ({ page }) => {
  await page.goto('./#/material');
  await expect(page.getByRole('heading', { name: 'Material', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Interactive learning apps' })).toBeVisible();
  await expect(page.getByText('2 items')).toBeVisible();

  // Filters narrow the list and live in the URL.
  await page.getByLabel('Topic').selectOption({ label: 'Linux' });
  await expect(page).toHaveURL(/topic=linux/);
  await expect(page.getByText('1 item')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Interactive learning apps' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText('2 items')).toBeVisible();

  await page.getByRole('link', { name: 'Interactive learning apps' }).click();
  await expect(page).toHaveURL(/#\/material\/interactive-apps$/);
  await expect(page.getByRole('heading', { name: 'Interactive learning apps', level: 1 })).toBeVisible();
  const card = page.getByRole('link', { name: 'StatLab101' });
  await expect(card).toHaveAttribute('href', 'https://mhoffmann-wbs.github.io/StatLab101/');
  await expect(card).toHaveAttribute('target', '_blank');

  const toc = page.getByRole('navigation', { name: 'On this page' });
  await toc.getByRole('button', { name: 'Generative AI' }).click();
  await expect(page.getByRole('heading', { name: 'Generative AI' })).toBeInViewport();
});

test('search from the top bar finds content and filters by type', async ({ page, isMobile }) => {
  await page.goto('./');
  if (isMobile) {
    await page.getByRole('link', { name: 'Search' }).click();
    await page.getByRole('searchbox', { name: 'Search terms' }).fill('linux');
  } else {
    await page.getByRole('searchbox', { name: 'Search' }).fill('linux');
    await page.keyboard.press('Enter');
  }
  await expect(page).toHaveURL(/#\/search\?q=linux/);
  await expect(page.getByRole('link', { name: 'Exam preparation apps' })).toBeVisible();
  await expect(page.getByText('1 item')).toBeVisible();

  await expect(page.getByRole('searchbox', { name: 'Search terms' })).toHaveValue('linux');
  await page.getByRole('searchbox', { name: 'Search terms' }).fill('nothing-matches-this');
  await expect(page.getByRole('heading', { name: 'Nothing found' })).toBeVisible();
});

test('topic page lists everything with that tag', async ({ page }) => {
  await page.goto('./#/material/exam-prep-apps');
  await page.getByRole('link', { name: 'Tableau', exact: true }).click();
  await expect(page).toHaveURL(/#\/topic\/tableau$/);
  await expect(page.getByRole('heading', { name: 'Tableau', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Exam preparation apps' })).toBeVisible();

  await page.goto('./#/topic/astrology');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('German UI translates names of courses and topics', async ({ page }) => {
  await page.goto('./#/topic/statistics');
  await page.getByRole('button', { name: 'Switch language to Deutsch' }).click();
  await expect(page.getByRole('heading', { name: 'Statistik', level: 1 })).toBeVisible();
});
