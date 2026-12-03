import { test, expect } from '@playwright/test';

// The WhatsApp page only hands out the invite link once the visitor agrees to
// the Code of Conduct. An unticked box is caught in the page, before the
// whatsapp-gate function is asked.
test.describe('WhatsApp gate', () => {
  test('asks for the Code of Conduct box before posting', async ({ page }) => {
    let posted = false;
    await page.route('**/.netlify/functions/whatsapp-gate', route => {
      posted = true;
      return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"refused"}' });
    });

    await page.goto('/whatsapp/');
    await page.getByRole('button', { name: 'Join the community' }).click();

    await expect(page.locator('#form-result')).toHaveText('Tick the box to agree to the Code of Conduct first.');
    await expect(page.getByRole('checkbox')).toBeFocused();
    expect(posted).toBe(false);
  });
});
