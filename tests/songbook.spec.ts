import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { currentSongbookRedirect } from '../netlify/edge-functions/current-songbook.js';
import { blockOtherOrigins, stubNetlifyEndpoints } from './utils/network';

/**
 * The songbook page lists the songbooks read from the songbook-generator's
 * bucket at build time (src/lib/songbooks.ts). When the bucket was unreachable it
 * links to the current songbook instead, so both outcomes are checked
 * against whatever the build produced. Covers live on another origin and are
 * blocked here.
 */
test.beforeEach(async ({ page, baseURL }) => {
  await blockOtherOrigins(page, new URL(baseURL!).origin);
  await stubNetlifyEndpoints(page);
});

test('lists the songbooks, or links to the current one', async ({ page }) => {
  await page.goto('/songbook/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Songbooks');

  const cards = page.locator('.songbook-panel > .songbook-grid .songbook-card');
  if ((await cards.count()) === 0) {
    await expect(page.locator('.songbook-fallback')).toHaveAttribute(
      'href',
      '/songbook/current/',
    );
    return;
  }

  // The current card uses the live redirect; other cards point to their dated PDFs.
  for (const card of await page.locator('.songbook-card').all()) {
    const link = card.locator('.songbook-card-link');
    if ((await card.getAttribute('id')) === 'current') {
      await expect(link).toHaveAttribute('href', '/songbook/current/');
    } else {
      await expect(card.locator('.songbook-card-link')).toHaveAttribute('href', /^https:\/\/.+\.pdf$/);
    }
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
  expect(properties.songbook_url).toBe(await link.getAttribute('data-songbook-url'));
  expect(properties.songbook_filename).toBe(await link.getAttribute('data-songbook-filename'));
  expect(properties.songbook_title).toBeTruthy();
});

test('every edition has a stable /songbook/<edition>/ link', () => {
  const redirects = readFileSync('dist/_redirects', 'utf-8');
  // The catch-all for editions the bucket did not have comes after the generated rules.
  const rules = redirects.split('\n').filter((line) => line.startsWith('/songbook/'));
  expect(rules.at(-1)).toBe('/songbook/:edition/ https://songbooks.ukuleletuesday.ie/:edition/ 302');
  for (const rule of rules.slice(0, -1)) {
    expect(rule).toMatch(/^\/songbook\/[\w-]+\/ https:\/\/\S+\.pdf 302$/);
  }
});

test('/songbook/#<edition> opens "Show all songbooks" and scrolls to the book', async ({ page }) => {
  await page.goto('/songbook/');
  const older = page.locator('.songbook-archive .songbook-card').first();
  test.skip((await older.count()) === 0, 'no older songbooks in this build');
  const edition = await older.getAttribute('id');

  await page.goto(`/songbook/#${edition}`);
  await expect(page.locator('.songbook-archive')).toHaveAttribute('open', '');
  await expectLandedOn(page, edition!);
});

test('/songbook/#<edition> shows the whole cover of a book listed first', async ({ page }) => {
  await page.goto('/songbook/');
  const first = page.locator('.songbook-panel > .songbook-grid .songbook-card').first();
  test.skip((await first.count()) === 0, 'no songbooks in this build');
  const edition = await first.getAttribute('id');

  await page.goto(`/songbook/#${edition}`);
  await expectLandedOn(page, edition!);
});

/** The book's whole cover is on screen, with its ring, and stays put once the covers above it load. */
async function expectLandedOn(page: Page, edition: string) {
  const cover = page.locator(`#${edition} .songbook-cover`);
  await expect(cover).toBeInViewport({ ratio: 1 });
  await expect(cover).toHaveCSS('outline-style', 'solid');
  const top = await cover.evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(4);
  await page.waitForTimeout(500);
  expect(await cover.evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(top, 0);
}

test('every card is a link target, and no id on the page is repeated', async ({ page }) => {
  await page.goto('/songbook/');
  for (const card of await page.locator('.songbook-card').all()) {
    const edition = await card.getAttribute('id');
    expect(edition).toMatch(/^[\w-]+$/);
    await expect(card.locator('.songbook-share')).toHaveAttribute('href', `#${edition}`);
  }
  // An edition named like another element on the page (say "support") would break its link.
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
  expect(ids.length).toBe(new Set(ids).size);
});

test('Share hands out the link to the book', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).shared = [];
    Object.defineProperty(navigator, 'share', {
      value: (data: unknown) => {
        (window as any).shared.push(data);
        return Promise.resolve();
      },
    });
  });
  await page.goto('/songbook/');
  const share = page.locator('.songbook-share').first();
  test.skip((await share.count()) === 0, 'no songbooks in this build');

  await share.click();
  const [data] = await page.evaluate(() => (window as any).shared);
  const edition = await page.locator('.songbook-card').first().getAttribute('id');
  expect(data.url).toBe(new URL(`/songbook/#${edition}`, page.url()).href);
  expect(data.title).toBeTruthy();
});

test('each songbook is a row, one per line on a phone and two on wider screens', async ({ page }) => {
  await page.goto('/songbook/');
  const cards = page.locator('.songbook-grid .songbook-card:not(.songbook-card-lead):visible');
  test.skip((await cards.count()) < 2, 'not enough songbooks in this build');

  // The cover is on the left of the title.
  const first = cards.first();
  const cover = (await first.locator('.songbook-cover').boundingBox())!;
  const title = (await first.locator('.songbook-title').boundingBox())!;
  expect(title.x).toBeGreaterThan(cover.x + cover.width);

  // Rows per line: one on a phone, two from 768px.
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  if (page.viewportSize()!.width <= 767) {
    expect(b!.x).toBeCloseTo(a!.x, 0);
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height - 1);
  } else {
    expect(b!.y).toBeCloseTo(a!.y, 0);
    expect(b!.x).toBeGreaterThan(a!.x + a!.width);
  }
});

test('the current songbook leads, across the panel, with "Open the songbook"', async ({ page }) => {
  await page.goto('/songbook/');
  const lead = page.locator('.songbook-card-lead');
  test.skip((await lead.count()) === 0, 'the current songbook is not listed first in this build');

  await expect(lead).toHaveAttribute('id', 'current');
  const grid = (await page.locator('.songbook-panel > .songbook-grid').boundingBox())!;
  expect((await lead.boundingBox())!.width).toBeCloseTo(grid.width, 0);

  const open = lead.locator('.songbook-open');
  await expect(open).toBeVisible();
  await expect(open).toHaveAttribute('href', (await lead.locator('.songbook-card-link').getAttribute('href'))!);
  // On a phone the button runs under the cover; on wider screens it sits beside it, under the text.
  const leadCover = (await lead.locator('.songbook-cover').boundingBox())!;
  const button = (await open.boundingBox())!;
  if (page.viewportSize()!.width <= 767) {
    expect(button.y).toBeGreaterThanOrEqual(leadCover.y + leadCover.height);
  } else {
    expect(button.x).toBeGreaterThan(leadCover.x + leadCover.width);
  }
});

test('Share is tall enough to tap', async ({ page }) => {
  await page.goto('/songbook/');
  const share = page.locator('.songbook-share').first();
  test.skip((await share.count()) === 0, 'no songbooks in this build');
  expect((await share.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('Share ends the date line of every book', async ({ page }) => {
  await page.goto('/songbook/');
  for (const card of await page.locator('.songbook-panel > .songbook-grid .songbook-card').all()) {
    const meta = card.locator('.songbook-meta');
    await expect(meta.locator('.songbook-share')).toHaveText('Share');
    // Whole 20px lines (it may wrap on a narrow phone): the padding that
    // makes Share tappable doesn't make the line taller.
    expect((await meta.boundingBox())!.height % 20).toBeLessThanOrEqual(1);
    await expect(card.locator('.songbook-card-link .songbook-share')).toHaveCount(0);
  }
});

test('"Open the songbook" is tracked as a Songbook Download', async ({ page }) => {
  await page.goto('/songbook/');
  const open = page.locator('.songbook-open');
  test.skip((await open.count()) === 0, 'the current songbook is not listed first in this build');

  await page.evaluate(() => {
    const calls: unknown[] = [];
    (window as any).trackedEvents = calls;
    (window as any).mixpanel = { track: (...args: unknown[]) => calls.push(args) };
    document.addEventListener('click', (event) => event.preventDefault());
  });
  await open.click();
  const [[name, properties]] = await page.evaluate(() => (window as any).trackedEvents);
  expect(name).toBe('Songbook Download');
  expect(properties.songbook_edition).toBe('current');
});

test('no songbook text is cut off', async ({ page }) => {
  await page.goto('/songbook/');
  const archive = page.locator('.songbook-archive summary');
  if ((await archive.count()) > 0) await archive.click();
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll('.songbook-card :is(.songbook-title, .songbook-updated, .songbook-subject)')]
      .filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent!.trim()),
  );
  expect(clipped).toEqual([]);
});

test('the current download follows a new manifest without a rebuild', async () => {
  const request = new Request('https://www.ukuleletuesday.ie/songbook/current/');
  const bucket = 'https://storage.googleapis.com/ukulele-tuesday-songbooks/current/';
  let filename = 'current-2026-12-06.pdf';
  const handler = currentSongbookRedirect(async (url: URL) => {
    expect(url.href).toBe(bucket + 'latest.json');
    return Response.json({ pdf_filename: filename });
  });

  const first = await handler(request);
  expect(first?.status).toBe(302);
  expect(first?.headers.get('location')).toBe(bucket + filename);
  expect(first?.headers.get('cache-control')).toBe('no-store');

  filename = 'current-2026-12-08.pdf';
  expect((await handler(request))?.headers.get('location')).toBe(bucket + filename);
});

test('the current download falls through to the generated redirect if the manifest fails', async () => {
  const request = new Request('https://www.ukuleletuesday.ie/songbook/current/');
  for (const fetchManifest of [
    async () => new Response(null, { status: 503 }),
    async () => Response.json({ pdf_filename: '../other.pdf' }),
    async () => new Response('not json'),
    async () => { throw new Error('bucket unavailable'); },
  ]) {
    expect(await currentSongbookRedirect(fetchManifest)(request)).toBeUndefined();
  }
});
