import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against a production build served under a sub-path, the way GitHub
// Pages serves it, so base-path mistakes show up here. Accounts and data use the Firebase
// emulators: run through `npm run test:e2e`, which starts them.
const BASE = '/PracticeHub/';
const PORT = 4173;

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
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    // The tests rely on the frozen test content, so editing content/ never breaks them.
    env: { VITE_BASE: BASE, VITE_USE_EMULATORS: '1', CONTENT_DIR: 'tests/fixtures/content' },
    url: `http://localhost:${PORT}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
