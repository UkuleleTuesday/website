import { readdirSync } from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { buildSync } from 'esbuild';
import { collectConsoleProblems } from './utils/console';
import { blockOtherOrigins, stubNetlifyEndpoints } from './utils/network';

/**
 * Production builds serve the SDK as an Astro chunk. On builds with analytics
 * disabled, inject the same module to exercise it against the stubbed API.
 */
test('Mixpanel loads from our origin and tracks through /mp/', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const requests: URL[] = [];
  page.on('request', (request) => requests.push(new URL(request.url())));
  await blockOtherOrigins(page, origin);
  await stubNetlifyEndpoints(page);
  const problems = collectConsoleProblems(page, origin);

  await page.goto('/', { waitUntil: 'networkidle' });
  const sdkChunk = readdirSync(path.join(__dirname, '../dist/_astro')).find((file) =>
    /^loader-module-with-async-modules\.[\w-]+\.js$/.test(file),
  );
  if (process.env.ENABLE_ANALYTICS === 'true' || sdkChunk) {
    expect(sdkChunk).toBeDefined();
    expect(requests.map((url) => url.href)).toContain(`${origin}/_astro/${sdkChunk}`);
  } else {
    expect(await page.evaluate(() => typeof window.mixpanel)).toBe('undefined');
    const bundle = buildSync({
      stdin: {
        contents: "import { initMixpanel } from './src/scripts/mixpanel.ts'; initMixpanel();",
        resolveDir: path.join(__dirname, '..'),
      },
      bundle: true,
      write: false,
      format: 'esm',
    });
    await page.addScriptTag({ type: 'module', content: bundle.outputFiles[0].text });
  }

  // The SDK batches events; the page view is flushed within a few seconds.
  await expect
    .poll(() => requests.some((url) => url.origin === origin && url.pathname === '/mp/track/'), { timeout: 15_000 })
    .toBe(true);
  expect(await page.evaluate(() => typeof window.mixpanel?.track)).toBe('function');
  expect(requests.filter(({ pathname, hostname }) =>
    pathname.startsWith('/mp-lib/') || /(^|\.)(mixpanel\.com|mxpnl\.com)$/.test(hostname),
  )).toEqual([]);
  expect(problems).toEqual([]);
});
