import { expect, type Page } from '@playwright/test';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';

/** Signs in through the sign-in page and waits until the app shows the signed-in shell. */
export async function signIn(page: Page, email: string, path = './#/account/signin') {
  await page.goto(path);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(SEED.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: /^Account menu for/ })).toBeVisible();
  // The top bar must fit (on phones it overflowed once, and taps hit the wrong buttons).
  const overflow = await page.evaluate(() => {
    const { document, innerWidth } = globalThis as unknown as { document: { documentElement: { scrollWidth: number } }; innerWidth: number };
    return document.documentElement.scrollWidth - innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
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

/** A fresh batch with its batch password: desktop and phone runs share the emulators, so tests that need their own students make their own batch. */
export async function newBatch(prefix: string) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  const batch = { id: `e2e-${prefix}-${stamp}`, name: `${prefix}-${stamp}`, code: `${prefix}${stamp}` };
  await asAdmin(async (db) => {
    await setDoc(doc(db, 'batches', batch.id), { name: batch.name, course: 'data-analytics', instructorEmails: [], archived: false, createdAt: Timestamp.now(), createdBy: 'e2e' });
    await setDoc(doc(db, 'joinCodes', batch.code), { batchId: batch.id, expiresAt: Timestamp.fromMillis(Date.now() + 86_400_000), createdBy: 'e2e', createdAt: Timestamp.now() });
  });
  return batch;
}

/**
 * The host closes the open question, which shows its results; once everyone has answered it
 * closes by itself (after a moment), so the button may be gone before the click.
 */
export async function showResults(host: Page) {
  const button = host.getByRole('button', { name: 'Show results' });
  await button.click({ timeout: 2500 }).catch(() => undefined);
  await expect(button).toBeHidden();
}
