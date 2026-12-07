import { expect, test, type Page } from '@playwright/test';
import { SEED } from '../../scripts/emulatorSeed';
import { newBatch, signIn, signUp, uniqueEmail } from './helpers';

// Voice, video and chat run peer to peer over WebRTC between the browsers on this machine; they
// find each other through the local signalling relay (playwright.config.ts) and use Chromium's
// fake microphone and camera.

const QUIZ = SEED.hiddenQuiz;
const panelOf = (page: Page) => page.getByRole('complementary', { name: 'Chat and voice' });

// The e2e code has no DOM types; what the page evaluations below touch.
type AudioLike = { srcObject: { getAudioTracks(): { readyState: string }[] } | null };
type VideoLike = { videoWidth: number; readyState: number; paused: boolean };

/** How many remote sounds this page plays from a live audio track. */
const liveAudio = (page: Page) =>
  page.locator('audio').evaluateAll((els) => els.filter((el) => (el as unknown as AudioLike).srcObject?.getAudioTracks().some((t) => t.readyState === 'live')).length);

/** Whether a video tile with this caption shows moving pictures. */
const playing = (page: Page, caption: string) =>
  panelOf(page)
    .getByRole('figure')
    .filter({ hasText: caption })
    .locator('video')
    .evaluate((el) => {
      const v = el as unknown as VideoLike;
      return v.videoWidth > 0 && v.readyState >= 2 && !v.paused;
    });

test('a host and three students hear each other, chat, see the host’s video and screen, raise hands; ending closes it all', async ({ page: host, browser }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'Four browsers with live media run once, on desktop');
  test.setTimeout(150_000);
  const batch = await newBatch('av');
  const stamp = Date.now() % 1e6;
  const names = [`Ada ${stamp}`, `Bob ${stamp}`, `Cleo ${stamp}`];
  const students = await Promise.all(names.map(() => browser.newPage()));
  await Promise.all(students.map((page, i) => signUp(page, uniqueEmail(`av-${i}`), names[i]!, batch.code)));

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  // Voice, video and chat are on the host's controls page.
  await host.goto(host.url().replace(/present$/, 'host'));

  for (const student of students) {
    await student.goto('./#/');
    await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
    await expect(student.getByText("You're in!")).toBeVisible();
  }

  // Everyone finds everyone: four people in each list, the host marked.
  for (const page of [host, ...students]) await expect(panelOf(page).getByRole('tab', { name: 'People (4)' })).toBeVisible({ timeout: 30_000 });
  await panelOf(students[0]!).getByRole('tab', { name: 'People (4)' }).click();
  await expect(panelOf(students[0]!).getByRole('listitem').filter({ hasText: SEED.instructor.name })).toContainText('Instructor');
  await panelOf(students[0]!).getByRole('tab', { name: 'Chat' }).click();

  // Chat reaches everyone.
  await panelOf(host).getByRole('textbox', { name: 'Message to everyone' }).fill('Welcome, everyone!');
  await panelOf(host).getByRole('button', { name: 'Send' }).click();
  for (const student of students) await expect(panelOf(student).getByRole('log')).toContainText('Welcome, everyone!');
  await panelOf(students[1]!).getByRole('textbox', { name: 'Message to everyone' }).fill('Hello from Bob');
  await panelOf(students[1]!).getByRole('textbox', { name: 'Message to everyone' }).press('Enter');
  await expect(panelOf(host).getByRole('log')).toContainText('Hello from Bob');
  await expect(panelOf(students[2]!).getByRole('log')).toContainText(names[1]!);

  // Everyone joins voice; the host turns the camera on.
  for (const page of [host, ...students]) await panelOf(page).getByRole('button', { name: 'Join voice' }).click();
  await panelOf(host).getByRole('button', { name: 'Camera on' }).click();
  for (const page of [host, ...students]) await expect.poll(() => liveAudio(page), { timeout: 30_000 }).toBe(3);
  for (const student of students) await expect.poll(() => playing(student, SEED.instructor.name), { timeout: 30_000 }).toBe(true);

  // Students join muted; the host can mute everyone who unmuted.
  const ada = panelOf(students[0]!);
  await ada.getByRole('button', { name: 'Unmute' }).click();
  await expect(ada.getByRole('button', { name: 'Mute', exact: true })).toBeVisible();
  // The fake microphone beeps: the host sees Ada speaking.
  await panelOf(host).getByRole('tab', { name: 'People (4)' }).click();
  const adaRow = panelOf(host).getByRole('listitem').filter({ hasText: names[0]! });
  await expect.poll(() => adaRow.getAttribute('data-speaking'), { timeout: 15_000 }).toBe('true');
  await panelOf(host).getByRole('button', { name: 'Mute everyone' }).click();
  await expect(ada.getByRole('button', { name: 'Unmute' })).toBeVisible();
  await expect(students[0]!.getByText('The instructor muted everyone.')).toBeVisible();

  // Bob raises his hand; the host sees it and lowers it.
  const bob = panelOf(students[1]!);
  await bob.getByRole('button', { name: 'Raise hand' }).click();
  const bobRow = panelOf(host).getByRole('listitem').filter({ hasText: names[1]! });
  await expect(bobRow.getByRole('img', { name: 'Hand raised' })).toBeVisible();
  // Raised hands come first, right after "You".
  await expect(panelOf(host).getByRole('listitem').nth(1)).toContainText(names[1]!);
  await panelOf(host).getByRole('button', { name: 'Lower the raised hand' }).click();
  await expect(bob.getByRole('button', { name: 'Raise hand' })).toBeVisible();
  await expect(students[1]!.getByText('The instructor lowered your hand.')).toBeVisible();
  await expect(bobRow.getByRole('img', { name: 'Hand raised' })).toBeHidden();

  // The host shares the screen (Chromium picks a screen by itself here); every student sees it above the page.
  await panelOf(host).getByRole('button', { name: 'Share screen' }).click();
  const screenOf = (page: Page) => page.getByRole('figure', { name: `${SEED.instructor.name}'s screen` });
  for (const student of students) {
    await expect
      .poll(() => screenOf(student).locator('video').evaluate((el) => (el as unknown as VideoLike).videoWidth > 0 && (el as unknown as VideoLike).readyState >= 2), { timeout: 30_000 })
      .toBe(true);
  }
  await panelOf(host).getByRole('button', { name: 'Stop sharing' }).click();
  for (const student of students) await expect(screenOf(student)).toBeHidden();
  await panelOf(host).getByRole('tab', { name: 'Chat' }).click();

  // Ending the session closes every connection; the chat stays readable.
  await host.getByRole('button', { name: 'End session' }).click();
  await host.getByRole('dialog').getByRole('button', { name: 'End', exact: true }).click();
  for (const page of [host, ...students]) {
    await expect(panelOf(page).getByText('The session has ended: voice, video and chat are closed.')).toBeVisible();
    await expect(page.locator('audio')).toHaveCount(0);
    await expect(panelOf(page).getByRole('tab', { name: 'People (1)' })).toBeVisible();
  }
  await expect(panelOf(students[2]!).getByRole('log')).toContainText('Welcome, everyone!');
  await expect(panelOf(host).getByRole('button', { name: 'Download chat' })).toBeEnabled();

  await Promise.all(students.map((page) => page.close()));
});

test('on a phone the panel starts collapsed and shows new messages', async ({ page: host, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'The narrow layout');
  const batch = await newBatch('avp');
  const student = await browser.newPage({ viewport: { width: 412, height: 839 }, isMobile: true, hasTouch: true });
  await signUp(student, uniqueEmail('av-phone'), `Pia ${Date.now() % 1e6}`, batch.code);

  await signIn(host, SEED.instructor.email, `./#/quizzes/${QUIZ.id}`);
  await host.getByRole('button', { name: 'Start live session' }).click();
  const dialog = host.getByRole('dialog', { name: 'Start a live session' });
  await dialog.getByRole('checkbox', { name: batch.name }).check();
  await dialog.getByRole('button', { name: 'Open the lobby' }).click();
  await expect(host).toHaveURL(/#\/live\/[^/]+\/present$/);
  await host.goto(host.url().replace(/present$/, 'host'));

  await student.goto('./#/');
  await student.getByRole('status').filter({ hasText: 'Live now:' }).getByRole('link', { name: 'Join' }).click();
  await expect(student.getByText("You're in!")).toBeVisible();
  await expect(panelOf(student)).toBeHidden();

  // The host's page is narrow too: open the panel to chat.
  await host.getByRole('button', { name: 'Chat and voice', exact: true }).click();
  await expect(panelOf(host).getByRole('tab', { name: 'People (2)' })).toBeVisible({ timeout: 30_000 });
  await panelOf(host).getByRole('textbox', { name: 'Message to everyone' }).fill('Can everyone see the question?');
  await panelOf(host).getByRole('button', { name: 'Send' }).click();

  const toggle = student.getByRole('button', { name: /^Chat and voice/ });
  await expect(toggle).toContainText('1');
  await toggle.click();
  await expect(panelOf(student).getByRole('log')).toContainText('Can everyone see the question?');
  await student.close();
});
