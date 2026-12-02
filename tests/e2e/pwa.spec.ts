import { expect, test } from '@playwright/test';
import { doc, getDoc } from 'firebase/firestore';
import { asAdmin } from '../../scripts/emulatorSeed';
import { signUp, uniqueEmail } from './helpers';

// The other specs block service workers (they intercept requests, which a service worker would
// bypass); this one needs it.
test.use({ serviceWorkers: 'allow' });

test('the app installs and works offline: a pack never opened can be studied, and the rating syncs later', async ({ page, context }) => {
  // Progress is written at most every 30 s per item, so the sync at the end can take that long.
  test.setTimeout(120_000);
  // The manifest the browser installs from.
  const manifest = (await (await page.request.get('./manifest.webmanifest')).json()) as { start_url: string; display: string; icons: { sizes: string }[] };
  expect(manifest).toMatchObject({ start_url: './', display: 'standalone' });
  expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));

  await signUp(page, uniqueEmail('offline'), 'Olga');
  // The service worker takes over and fetches the flashcard packs in the background.
  // (The e2e code has no DOM types.)
  await page.waitForFunction(() => (navigator as unknown as { serviceWorker: { controller: unknown } }).serviceWorker.controller !== null, undefined, { timeout: 30_000 });
  await page.goto('./#/account/profile');
  await expect(page.getByText('Flashcards available offline: 1 of 1 packs.')).toBeVisible({ timeout: 30_000 });
  // The pack's images are fetched right after it.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const w = globalThis as unknown as { caches: { match: (url: string) => Promise<unknown> }; location: { href: string } };
          return !!(await w.caches.match(new URL('content/cards/sql-basics/images/where.svg', w.location.href).href));
        }),
      { timeout: 30_000 },
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("You're offline.")).toBeVisible();
  await page.getByRole('link', { name: 'Flashcards' }).first().click();
  await page.getByRole('link', { name: 'SQL basics' }).click();
  await expect(page.getByText('0 of 4 cards learned')).toBeVisible();
  await page.getByRole('button', { name: 'Study (3 cards)' }).click();
  await expect(page.getByRole('region', { name: 'Flashcard' })).toContainText('Which clause filters rows before grouping?');
  await page.keyboard.press('Space');
  await expect.poll(() => page.getByRole('img', { name: 'Rows filtered by WHERE' }).evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: /^Easy/ }).click();
  await expect(page.getByRole('region', { name: 'Flashcard' })).toContainText('Which operator matches a pattern?');

  // Back online, the rating reaches Firestore (the progress queue writes it when it can).
  await context.setOffline(false);
  await expect(page.getByText("You're offline.")).toBeHidden();
  const uid = await page.evaluate(() => Object.keys(localStorage).find((k) => k.startsWith('ph.progressCache.'))?.split('.')[2]);
  expect(uid).toBeTruthy();
  await expect
    .poll(
      () => asAdmin(async (db) => Object.keys(((await getDoc(doc(db, `progress/${uid}/items/cards:sql-basics`))).data()?.details ?? {}) as object).length),
      { timeout: 60_000 },
    )
    .toBe(1);
});
