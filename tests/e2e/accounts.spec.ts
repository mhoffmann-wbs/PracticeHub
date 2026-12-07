import { expect, test, type Page } from '@playwright/test';
import { collection, collectionGroup, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { asAdmin, SEED } from '../../scripts/emulatorSeed';
import { signIn, signUp, uniqueEmail } from './helpers';

async function openMenu(page: Page) {
  await page.getByRole('button', { name: /^Account menu for/ }).click();
}

test('signed-out visitors see the sign-in page; privacy stays public', async ({ page }) => {
  await page.goto('./#/material');
  await expect(page.getByRole('heading', { name: 'Practise data and cloud skills' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Interactive learning apps' })).toHaveCount(0);

  await page.goto('./#/privacy');
  await expect(page.getByRole('heading', { name: 'Privacy notice', level: 1 })).toBeVisible();
});

test('the privacy notice opens over the sign-up form without losing what was typed', async ({ page }) => {
  await page.goto('./#/account/signup');
  await page.getByLabel('Display name').fill('Katherine');
  // The first link: the consent checkbox's (the second is under "Continue with GitHub").
  await page.getByRole('button', { name: 'Privacy notice' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Privacy notice' });
  await expect(dialog.getByRole('heading', { name: 'What we store' })).toBeVisible();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await dialog.getByRole('button', { name: 'Close' }).last().click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/account\/signup$/);
  await expect(page.getByLabel('Display name')).toHaveValue('Katherine');
});

test('signing in at a protected page shows that page', async ({ page }) => {
  await page.goto('./#/material');
  await page.getByLabel('Email').fill(SEED.student.email);
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is wrong.')).toBeVisible();

  await page.getByLabel('Password', { exact: true }).fill(SEED.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Material', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/material$/);
});

test('sign-up with a batch password joins the batch; the profile lists it', async ({ page }) => {
  await signUp(page, uniqueEmail('new'), 'Grace', SEED.joinCode);
  await expect(page.getByText('You joined DS-2026-09.')).toBeVisible();
  await expect(page.getByText(/Please confirm your email address/)).toBeVisible();

  await openMenu(page);
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await expect(page.getByRole('region', { name: 'Your batches' }).getByText('DS-2026-09')).toBeVisible();
});

test('wrong, archived and repeated batch passwords are rejected', async ({ page }) => {
  await signIn(page, SEED.student.email, './#/account/profile');
  const batches = page.getByRole('region', { name: 'Your batches' });
  const field = batches.getByLabel('Batch password');

  await field.fill('nope-nope-nope');
  await batches.getByRole('button', { name: 'Join batch' }).click();
  await expect(batches.getByText("This batch password doesn't exist.")).toBeVisible();

  await field.fill(SEED.archivedCode);
  await batches.getByRole('button', { name: 'Join batch' }).click();
  await expect(batches.getByText("This batch password doesn't exist.")).toBeVisible();

  await field.fill(SEED.joinCode.toUpperCase());
  await batches.getByRole('button', { name: 'Join batch' }).click();
  await expect(batches.getByText("You're already in this batch.")).toBeVisible();
});

test('an instructor creates a batch and sees a new student join', async ({ page, browser }) => {
  await signIn(page, SEED.instructor.email);
  await page.getByRole('navigation', { name: 'Main navigation' }).filter({ visible: true }).getByRole('link', { name: 'Batches' }).click();
  await expect(page.getByRole('link', { name: SEED.batch.name })).toBeVisible();

  const name = `DA-${Date.now()}`;
  await page.getByRole('button', { name: 'New batch' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Course').selectOption({ label: 'Data Analytics' });
  await page.getByRole('button', { name: 'Create batch' }).click();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();

  const code = (await page.locator('code').first().textContent()) ?? '';
  expect(code).toMatch(/^[a-z0-9]{5}-[a-z0-9]{5}$/);
  await expect(page.getByRole('heading', { name: '0 members' })).toBeVisible();

  const student = await browser.newPage();
  await signUp(student, uniqueEmail('joiner'), 'Linus', code);
  await expect(student.getByText(`You joined ${name}.`)).toBeVisible();
  // The student's session lists the batch in their summary, which the overview queries.
  const batchId = page.url().match(/batches\/([^/]+)\/manage/)![1]!;
  await expect
    .poll(async () => asAdmin(async (db) => (await getDocs(query(collection(db, 'summaries'), where('batches', 'array-contains', batchId)))).docs.map((d) => d.data().name)), { timeout: 20_000 })
    .toEqual(['Linus']);
  await student.close();

  await expect(page.getByRole('heading', { name: '1 member' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Linus', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Overview' }).click();
  await expect(page.getByRole('region', { name: 'Progress per student and item' }).getByRole('link', { name: 'Linus' })).toBeVisible();
});

test('students cannot open instructor pages', async ({ page }) => {
  await signIn(page, SEED.loneStudent.email, './#/batches');
  await expect(page.getByRole('heading', { name: 'For instructors only' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Batches' })).toHaveCount(0);
});

test('deleting an account removes its profile and memberships', async ({ page }) => {
  const email = uniqueEmail('leaver');
  const name = `Temp ${Date.now() % 1e6}`;
  await signUp(page, email, name, SEED.joinCode);
  await expect(page.getByText('You joined DS-2026-09.')).toBeVisible();
  await page.goto('./#/quizzes/uml-clustering');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('checkbox', { name: /Clustering data into groups/ }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  const uid = await asAdmin(async (db) => (await getDocs(query(collectionGroup(db, 'members'), where('displayName', '==', name)))).docs[0]?.id);
  expect(uid).toBeTruthy();
  await expect.poll(async () => asAdmin(async (db) => (await getDoc(doc(db, 'progress', uid!, 'items', 'quiz:uml-clustering'))).exists()), { timeout: 40_000 }).toBe(true);

  await openMenu(page);
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Delete account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  await dialog.getByLabel('Password').fill(SEED.password);
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();

  const left = await asAdmin(async (db) => ({
    profile: (await getDoc(doc(db, 'users', uid!))).exists(),
    member: (await getDoc(doc(db, 'batches', SEED.batch.id, 'members', uid!))).exists(),
    mirror: (await getDoc(doc(db, 'users', uid!, 'batches', SEED.batch.id))).exists(),
    progress: (await getDoc(doc(db, 'progress', uid!, 'items', 'quiz:uml-clustering'))).exists(),
    summary: (await getDoc(doc(db, 'summaries', uid!))).exists(),
  }));
  expect(left).toEqual({ profile: false, member: false, mirror: false, progress: false, summary: false });

  await page.goto('./#/account/signin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(SEED.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is wrong.')).toBeVisible();
});

test('connecting GitHub: unknown accounts stay students; accounts linked elsewhere are refused', async ({ page }) => {
  await signUp(page, uniqueEmail('linker'), 'Margaret');
  await page.goto('./#/account/profile');
  const card = page.getByRole('region', { name: 'GitHub', exact: true });

  // The Auth emulator shows its own GitHub sign-in window with a form for a new fake account.
  let popupPromise = page.waitForEvent('popup');
  await card.getByRole('button', { name: 'Connect GitHub' }).click();
  let popup = await popupPromise;
  await popup.waitForLoadState();
  // The widget wires up its buttons after loading; retry until the form opens.
  await expect(async () => {
    await popup.getByText('Add new account').click();
    await expect(popup.locator('#email-input')).toBeVisible({ timeout: 1000 });
  }).toPass();
  await popup.locator('#email-input').fill(uniqueEmail('gh'));
  await popup.locator('#display-name-input').fill('margaret-gh');
  await popup.locator('#sign-in').click();

  await expect(card.getByText('Connected to the GitHub account margaret-gh.')).toBeVisible();
  await expect(card.getByText(/is not on the instructor list/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Batches' })).toHaveCount(0);

  await card.getByRole('button', { name: 'Disconnect' }).click();
  await expect(card.getByRole('button', { name: 'Connect GitHub' })).toBeVisible();

  // The seeded instructor's GitHub account can't be taken over by another PracticeHub account.
  popupPromise = page.waitForEvent('popup');
  await card.getByRole('button', { name: 'Connect GitHub' }).click();
  popup = await popupPromise;
  await popup.waitForLoadState();
  await popup.getByText(SEED.instructor.githubName).click();
  await expect(card.getByText('This GitHub account is already connected to another PracticeHub account.')).toBeVisible();
});

test('signing up with GitHub joins the batch; the account has no password and is deleted with GitHub', async ({ page }) => {
  await page.goto(`./#/account/signup?code=${SEED.joinCode}`);
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with GitHub' }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  await expect(async () => {
    await popup.getByText('Add new account').click();
    await expect(popup.locator('#email-input')).toBeVisible({ timeout: 1000 });
  }).toPass();
  await popup.locator('#email-input').fill(uniqueEmail('ghnew'));
  await popup.locator('#display-name-input').fill('hedy-gh');
  await popup.locator('#sign-in').click();
  await expect(page.getByText('You joined DS-2026-09.')).toBeVisible();
  // GitHub's address needs no confirmation.
  await expect(page.getByText(/Please confirm your email address/)).toHaveCount(0);

  await page.goto('./#/account/profile');
  await expect(page.getByLabel('Display name')).toHaveValue('hedy-gh');
  await expect(page.getByRole('region', { name: 'Your batches' }).getByText('DS-2026-09')).toBeVisible();
  const card = page.getByRole('region', { name: 'GitHub', exact: true });
  await expect(card.getByText('You signed up with this GitHub account, so it stays connected.')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Disconnect' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Password' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Delete account' }).click();
  const confirm = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Confirm with GitHub and delete' }).click();
  const again = await confirm;
  await again.waitForLoadState();
  await again.getByText('hedy-gh').click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('the seeded instructor is recognised through the linked GitHub account', async ({ page }) => {
  await signIn(page, SEED.instructor.email, './#/account/profile');
  const card = page.getByRole('region', { name: 'GitHub', exact: true });
  await expect(card.getByText(`Connected to the GitHub account ${SEED.instructor.githubName}.`)).toBeVisible();
  await expect(card.getByText('You are recognised as an instructor.')).toBeVisible();
});
