import { test, expect, Page } from '@playwright/test';

/**
 * The homepage hero's video (src/scripts/home-hero-video.ts): a muted loop that
 * plays on its own, can be paused, and stays a still, without downloading the
 * video, for visitors who ask for reduced motion. It comes in a portrait cut
 * for phones and a landscape cut for wider screens.
 *
 * Not every test browser can decode the video, so play() is stubbed where the
 * test is about the button rather than the codec. The suite runs with reduced
 * motion (playwright.config.ts) unless a test says otherwise.
 */

const toggle = (page: Page) => page.locator('[data-hero-video-toggle]');
const video = (page: Page) => page.locator('[data-hero-video]');
const stubPlay = (page: Page) =>
  page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
  });
const videoRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/assets/videos/')) urls.push(request.url());
  });
  return urls;
};

test.describe('Homepage hero video', () => {
  test('plays on its own, and the button pauses and restarts it', async ({ page }) => {
    // The suite asks for reduced motion (playwright.config.ts); this test is about the visitor who doesn't.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await stubPlay(page);
    await page.goto('/');
    await expect(toggle(page)).toHaveText('Pause video');

    await toggle(page).click();
    await expect(toggle(page)).toHaveText('Play video');
    expect(await video(page).evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);

    await toggle(page).click();
    await expect(toggle(page)).toHaveText('Pause video');
    await expect(video(page)).toHaveAttribute('src', /\/assets\/videos\/ukulele-tuesday-night-(portrait|landscape)\.(webm|mp4)$/);
  });

  test('plays the portrait cut on phones and the landscape cut on wider screens', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await stubPlay(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(toggle(page)).toHaveText('Pause video');
    await expect(video(page)).toHaveAttribute('src', /-portrait\.(webm|mp4)$/);

    // Turning a tablet or widening the window switches to the other cut.
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(video(page)).toHaveAttribute('src', /-landscape\.(webm|mp4)$/);
    await expect(toggle(page)).toHaveText('Pause video');
  });

  test('stays a still with reduced motion, until the visitor presses play', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const requests = videoRequests(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(toggle(page)).toHaveText('Play video');
    expect(requests).toEqual([]);
    await expect(page.locator('.home-hero-poster')).toHaveAttribute('src', /\.webp$/);
  });

  test('credits the footage at the bottom of the page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-footer__credit')).toHaveText(/footage by Abby Dank \(@abbydankmusic\)/);
    await page.goto('/songbook/');
    await expect(page.locator('.site-footer__credit')).toHaveCount(0);
  });

  test('shows the still and no button without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const requests = videoRequests(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(toggle(page)).toBeHidden();
    expect(requests).toEqual([]);
    await context.close();
  });
});
