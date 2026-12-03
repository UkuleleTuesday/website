import { defineConfig, devices } from '@playwright/test';

/** The functional tests (README, Running the Tests). */
export default defineConfig({
  testDir: './tests',
  /* The visual regression suite runs on demand only (see README); set VRT=1 to include it. */
  testIgnore: process.env.VRT === '1' ? [] : ['**/snapshots.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html']] : 'html',
  use: {
    baseURL: 'http://localhost:8000',
    trace: 'on-first-retry',
    /* Emulates prefers-reduced-motion: reduce. */
    contextOptions: {
      reducedMotion: 'reduce',
    },
  },

  /* A desktop browser, an Android phone and an iPhone. */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Android (Chrome, Pixel 7)',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'iOS (Mobile Safari, iPhone 13)',
      use: { ...devices['iPhone 13'] },
    },
  ],

  webServer: {
     /* Serves the built site in dist/: run `pnpm build` first. */
     command: 'pnpm exec astro preview --port 8000 --ignore-lock',
     url: 'http://localhost:8000',
     reuseExistingServer: !process.env.CI,
     stdout: 'ignore',
     stderr: 'pipe',
  },
});
