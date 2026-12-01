import { expect, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';

/** Signs in through the sign-in page and waits until the app shows the signed-in shell. */
export async function signIn(page: Page, email: string, path = './#/account/signin') {
  await page.goto(path);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(SEED.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: /^Account menu for/ })).toBeVisible();
}

export const uniqueEmail = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.org`;

/** Creates an account through the sign-up page (optionally joining a batch) and waits until it's done. */
export async function signUp(page: Page, email: string, name: string, code = '') {
  await page.goto('./#/account/signup');
  await page.getByLabel('Display name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(SEED.password);
  if (code) await page.getByLabel('Batch password').fill(code);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: `Account menu for ${name}` })).toBeVisible();
  // The sign-up page navigates on by itself once it's done; wait for that before going elsewhere.
  await expect(page).not.toHaveURL(/signup/);
}
