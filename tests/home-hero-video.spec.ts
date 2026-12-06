import { test, expect, Page } from '@playwright/test';

/**
 * The homepage hero's video (src/scripts/home-hero-video.ts): a muted loop that
 * plays on its own, can be paused, and stays a still, without downloading the
 * video, for visitors who ask for reduced motion.
 *
 * Not every test browser can decode the video, so play() is stubbed where the
 * test is about the button rather than the codec. The suite runs with reduced
 * motion (playwright.config.ts) unless a test says otherwise.
 */

const toggle = (page: Page) => page.locator('[data-hero-video-toggle]');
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
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = function () {
        return Promise.resolve();
      };
    });
    await page.goto('/');
    await expect(toggle(page)).toHaveText('Pause video');

    await toggle(page).click();
    await expect(toggle(page)).toHaveText('Play video');
    expect(await page.locator('[data-hero-video]').evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);

    await toggle(page).click();
    await expect(toggle(page)).toHaveText('Pause video');
    await expect(page.locator('[data-hero-video]')).toHaveAttribute('src', /\/assets\/videos\/ukulele-tuesday-night\.(webm|mp4)$/);
  });

  test('stays a still with reduced motion, until the visitor presses play', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const requests = videoRequests(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(toggle(page)).toHaveText('Play video');
    expect(requests).toEqual([]);
    await expect(page.locator('[data-hero-video]')).toHaveAttribute('poster', /\.webp$/);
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
