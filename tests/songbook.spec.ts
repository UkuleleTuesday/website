import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { blockOtherOrigins, stubNetlifyEndpoints } from './utils/network';

/**
 * The songbook page lists the songbooks from the songbooks feed
 * (load_songbooks_feed in build.py). When the feed was unavailable at build
 * time it links to the current songbook instead, so both outcomes are checked
 * against whatever the build produced. Covers live on another origin and are
 * blocked here.
 */
test.beforeEach(async ({ page, baseURL }) => {
  await blockOtherOrigins(page, new URL(baseURL!).origin);
  await stubNetlifyEndpoints(page);
});

test('lists the songbooks, or links to the current one', async ({ page }) => {
  await page.goto('/songbook/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ukulele Tuesday Songbook');

  const cards = page.locator('.songbook-panel > .songbook-grid .songbook-card');
  if ((await cards.count()) === 0) {
    await expect(page.locator('.songbook-fallback')).toHaveAttribute(
      'href',
      'https://songbooks.ukuleletuesday.ie/current/',
    );
    return;
  }

  // Every card opens a PDF and has a title and a cover with fixed proportions.
  for (const card of await page.locator('.songbook-card').all()) {
    await expect(card.locator('.songbook-card-link')).toHaveAttribute('href', /^https:\/\/.+\.pdf$/);
    await expect(card.locator('.songbook-title')).not.toBeEmpty();
    await expect(card.locator('img')).toHaveAttribute('width', '1242');
    await expect(card.locator('img')).toHaveAttribute('height', '1755');
  }
});

test('older songbooks are behind "Show all songbooks"', async ({ page }) => {
  await page.goto('/songbook/');
  const archive = page.locator('.songbook-archive');
  test.skip((await archive.count()) === 0, 'no older songbooks in this build');

  const older = archive.locator('.songbook-card').first();
  await expect(older).toBeHidden();
  await archive.locator('summary').click();
  await expect(older).toBeVisible();
});

test('opening a songbook is tracked as a Songbook Download', async ({ page }) => {
  await page.goto('/songbook/');
  const link = page.locator('.songbook-card-link').first();
  test.skip((await link.count()) === 0, 'no songbooks in this build');

  await page.evaluate(() => {
    const calls: unknown[] = [];
    (window as any).trackedEvents = calls;
    (window as any).mixpanel = { track: (...args: unknown[]) => calls.push(args) };
    // Keep the page: the test only needs the click handler to run.
    document.addEventListener('click', (event) => event.preventDefault());
  });
  await link.click();

  const [[name, properties]] = await page.evaluate(() => (window as any).trackedEvents);
  expect(name).toBe('Songbook Download');
  expect(properties.songbook_url).toBe(await link.getAttribute('href'));
  expect(properties.songbook_title).toBeTruthy();
});

test('every edition has a stable /songbook/<edition>/ link', () => {
  const redirects = readFileSync('public/_redirects', 'utf-8');
  // The catch-all for editions the feed did not list comes after the generated rules.
  const rules = redirects.split('\n').filter((line) => line.startsWith('/songbook/'));
  expect(rules.at(-1)).toBe('/songbook/:edition/ https://songbooks.ukuleletuesday.ie/:edition/ 302');
  for (const rule of rules.slice(0, -1)) {
    expect(rule).toMatch(/^\/songbook\/[\w-]+\/ https:\/\/\S+\.pdf 302$/);
  }
});
