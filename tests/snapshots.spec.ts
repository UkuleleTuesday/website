import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import { waitForFonts } from './utils/fontDiagnostics';
import { getPageFiles } from './utils/pages';

/*
 * This suite is not part of pull request CI: playwright.config.ts ignores it
 * unless VRT=1 is set. It runs on demand via the "Visual Regression" workflow,
 * which also regenerates the committed baselines on the CI runners.
 */
const pageFiles = getPageFiles();


async function waitForImages(page: Page): Promise<void> {
  // Load lazy images now rather than when they scroll into view.
  await page.evaluate(() => {
    for (const img of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) {
      img.setAttribute('loading', 'eager');
    }
  });

  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll<HTMLImageElement>('img')];

    // img.decode() waits for the image to be fetched and decoded (img.complete
    // fires too early for decoding="async" images), and fonts.ready for the
    // web fonts, so nothing reflows between screenshots.
    await Promise.all([...imgs.map((img) => img.decode().catch(() => {})), document.fonts.ready]);

    // No focus ring in the screenshot.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // Two frames: one for the layout the decoded images cause, one to paint it.
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    // And one more for the fonts to paint.
    await new Promise<void>((r) => requestAnimationFrame(r));
  });

  // Catch any secondary requests the image loads may have triggered
  await page.waitForLoadState('networkidle');
}

async function setupPageForSnapshot(page: Page, pageFile: string): Promise<Error | null> {
    try {
        await page.goto(pageFile, { waitUntil: 'networkidle', timeout: 20000 });
        await waitForImages(page);
        await waitForFonts(page);
        return null;
    } catch (e) {
        console.log(`Navigation issue on ${pageFile}: ${e}`);
        return e as Error;
    }
}

test.describe('Visual Regression Tests', () => {
    for (const pageFile of pageFiles) {
        test.describe(pageFile, () => {
            let navigationError: Error | null = null;

            test.beforeEach(async ({ page }) => {
                navigationError = await setupPageForSnapshot(page, pageFile);
            });

            test(`default state`, async ({ page }) => {
                test.slow();
                await expect(page).toHaveScreenshot(`${pageFile}.png`, { animations: 'disabled', fullPage: true, maxDiffPixelRatio: 0.05, timeout: 10000, stylePath: path.join(__dirname, 'utils', 'snapshot.css') });
                if (navigationError) {
                    console.log(`(Non-fatal) navigation error recorded for ${pageFile}:`, navigationError);
                }
            });
        });
    }
});
