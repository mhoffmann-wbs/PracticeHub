import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against a production build served under a sub-path, the way GitHub
// Pages serves it, so base-path mistakes show up here. Accounts and data use the Firebase
// emulators: run through `npm run test:e2e`, which starts them.
const BASE = '/PracticeHub/';
const PORT = 4173;
// Live voice, video and chat signal through a local relay instead of the public ones.
const SIGNALING_PORT = 8787;

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // The emulators and five browsers share one machine; give UI updates a little more time.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}${BASE}`,
    trace: 'on-first-retry',
    // Requests from a service worker skip Playwright's interception, which several specs use; the
    // PWA spec allows it for itself.
    serviceWorkers: 'block',
    // Fake microphone and camera, allowed without asking; local addresses instead of mDNS names,
    // so browsers on this machine connect directly.
    launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
      // The tests rely on the frozen test content, so editing content/ never breaks them.
      env: { VITE_BASE: BASE, VITE_USE_EMULATORS: '1', CONTENT_DIR: 'tests/fixtures/content', VITE_SIGNALING_URLS: `ws://127.0.0.1:${SIGNALING_PORT}` },
      url: `http://localhost:${PORT}${BASE}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: 'node scripts/signalingRelay.ts',
      env: { SIGNALING_PORT: String(SIGNALING_PORT) },
      port: SIGNALING_PORT,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
