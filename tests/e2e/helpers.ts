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
