import { test, expect } from '@playwright/test';
import { getPageFiles } from './utils/pages';

/**
 * Every disclosure (<details>) shows its row mark (src/components/RowMark.astro):
 * a plus while closed and a minus while open. The mark is markup, not CSS, so a
 * <summary> written without <RowMark kind="disclosure" /> has no mark at all.
 */
test.describe('Disclosures', () => {
  for (const pageFile of getPageFiles()) {
    test(`${pageFile}: every disclosure shows a plus, or a minus when open`, async ({ page }) => {
      await page.goto(pageFile);

      const summaries = page.locator('details > summary');
      for (const summary of await summaries.all()) {
        const label = (await summary.innerText()).trim();
        const details = summary.locator('xpath=..');
        const closed = summary.locator('.row-mark__closed');
        const open = summary.locator('.row-mark__open');
        await expect(closed, `"${label}" has no plus`).toHaveCount(1);
        await expect(open, `"${label}" has no minus`).toHaveCount(1);

        const isOpen = await details.evaluate((el) => (el as HTMLDetailsElement).open);
        await expect(isOpen ? open : closed, `"${label}" shows the wrong mark`).toBeVisible();
        await expect(isOpen ? closed : open).toBeHidden();
      }
    });
  }
});
