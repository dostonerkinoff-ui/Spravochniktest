import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// The companion suite checks the real 6,512 records, which the public repository does not
// carry. Without them a smaller suite covers what works before a base is loaded.
const hasOwnerData = existsSync('public/data/leonida/points.v1.json');
const companionSpec = hasOwnerData ? 'leonida-companion.spec.ts' : 'leonida-public.spec.ts';

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4330';
/** Set E2E_CHANNEL=chrome to use an installed Chrome instead of Playwright's bundled Chromium. */
const channel = process.env.E2E_CHANNEL || undefined;
/** The upstream Atlas suite runs against the classic interface, which is kept unchanged. */
const classic = {
  cookies: [],
  origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: 'leonida:shell', value: 'classic' }] }],
};

export default defineConfig({
  testDir: './tests/e2e',
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      testMatch: 'atlas-local-first.spec.ts',
      use: { ...devices['Desktop Chrome'], channel, storageState: classic },
    },
    {
      name: 'mobile-safari',
      testMatch: 'atlas-local-first.spec.ts',
      use: { ...devices['iPhone 14'], storageState: classic },
    },
    {
      name: 'leonida-phone',
      testMatch: companionSpec,
      use: { ...devices['Pixel 7'], channel, locale: 'ru-RU' },
    },
    {
      name: 'leonida-iphone',
      testMatch: companionSpec,
      use: { ...devices['iPhone 14'], locale: 'ru-RU' },
    },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: 'pnpm start',
    url: 'http://127.0.0.1:4330',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
