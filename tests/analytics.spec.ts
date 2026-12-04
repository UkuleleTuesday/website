import path from 'node:path';
import { test, expect } from '@playwright/test';
import { buildSync } from 'esbuild';
import { collectConsoleProblems } from './utils/console';
import { blockOtherOrigins, stubNetlifyEndpoints } from './utils/network';

/**
 * Mixpanel is loaded through its official snippet with the SDK and the
 * tracking API proxied through our own origin (see src/scripts/mixpanel.ts and
 * netlify.toml), so tracking protection has nothing to block and the console
 * stays clean (issue #125).
 *
 * Production builds (ENABLE_ANALYTICS=true) bundle src/scripts/mixpanel.ts
 * into every page; other builds leave it out. When the page has no Mixpanel,
 * the same module is bundled here and added to it, and its requests are
 * inspected either way.
 */
test('Mixpanel loads through our origin and only talks to the Netlify proxies', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await blockOtherOrigins(page, origin);
  await stubNetlifyEndpoints(page);
  const problems = collectConsoleProblems(page, origin);

  await page.goto('/');
  if (!(await page.evaluate(() => 'mixpanel' in window))) {
    const bundle = buildSync({ entryPoints: [path.join(__dirname, '../src/scripts/mixpanel.ts')], bundle: true, write: false, format: 'esm' });
    await page.addScriptTag({ type: 'module', content: bundle.outputFiles[0].text });
  }

  // The SDK batches events; the page view is flushed within a few seconds.
  await expect
    .poll(() => requests.find((url) => url.includes('/mp/track/')), { timeout: 15_000 })
    .toMatch(new RegExp(`^${origin}/mp/track/\\?`));
  expect(requests).toContain(`${origin}/mp-lib/mixpanel-2-latest.min.js`);
  expect(requests.filter((url) => /(^|\.)(mixpanel\.com|mxpnl\.com)$/.test(new URL(url).hostname))).toEqual([]);
  expect(problems).toEqual([]);
});
