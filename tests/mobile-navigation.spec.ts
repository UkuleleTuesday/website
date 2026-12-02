import { test, expect } from '@playwright/test';

test.describe('Mobile Navigation', () => {
  test('mobile menu should be hidden on desktop', async ({ page }) => {
    await page.goto('/');
    
    // Set desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 });
    
    // Mobile menu button should not be visible on desktop
    const hamburger = page.getByRole('button', { name: 'Menu' });
    await expect(hamburger).not.toBeVisible();
    
    // Desktop navigation should be visible
    const desktopNav = page.locator('.site-nav');
    await expect(desktopNav).toBeVisible();
    
    // Check that all navigation links are visible in the main navigation
    const mainNav = page.locator('.site-nav');
    await expect(mainNav.getByRole('link', { name: 'Book Us' })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Play-Along Session' })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Songbook' })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Support Us' })).toBeVisible();

    // The Press page is hidden from navigation while it is folded into other pages (#174).
    await expect(mainNav.getByRole('link', { name: 'Press' })).toHaveCount(0);
  });

  test('mobile menu should work on mobile viewport', async ({ page }) => {
    await page.goto('/');
    
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Mobile menu button should be visible on mobile
    const hamburger = page.getByRole('button', { name: 'Menu' });
    await expect(hamburger).toBeVisible();
    
    // Mobile menu should be initially hidden
    const mobileMenu = page.locator('#phone-menu');
    await expect(mobileMenu).not.toBeVisible();
    
    // Click hamburger button to open mobile menu
    await hamburger.click();
    
    // Mobile menu should now be visible
    await expect(mobileMenu).toBeVisible();
    
    // Check that all navigation links are accessible in mobile menu
    await expect(mobileMenu.getByRole('link', { name: 'Book Us' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Play-Along Session' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Songbook' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Support Us' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Press' })).toHaveCount(0);
    
    // The menu button says the menu is open
    await expect(hamburger).toHaveAttribute('aria-expanded', 'true');
  });

  test('mobile menu should close when clicking navigation link', async ({ page }) => {
    await page.goto('/');
    
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    const hamburger = page.getByRole('button', { name: 'Menu' });
    const mobileMenu = page.locator('#phone-menu');
    
    // Open mobile menu
    await hamburger.click();
    await expect(mobileMenu).toBeVisible();
    
    // Click on a navigation link
    await mobileMenu.getByRole('link', { name: 'Book Us' }).click();
    
    // Should navigate to the Book Us page
    await expect(page).toHaveURL('/book-us/');
    
    // Mobile menu should be closed after navigation (check after page loads)
    await page.waitForLoadState();
    await expect(page.locator('#phone-menu')).not.toBeVisible();
  });

  test('mobile menu hamburger animation works', async ({ page }) => {
    await page.goto('/');
    
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    const hamburger = page.getByRole('button', { name: 'Menu' });
    
    // Initially the menu is closed
    await expect(hamburger).toHaveAttribute('aria-expanded', 'false');
    
    // Click to open
    await hamburger.click();
    await expect(hamburger).toHaveAttribute('aria-expanded', 'true');
    
    // Click to close
    await hamburger.click();
    await expect(hamburger).toHaveAttribute('aria-expanded', 'false');
  });

  test('the menu button is a button that says whether the menu is open', async ({ page }) => {
    await page.goto('/');
    await page.setViewportSize({ width: 375, height: 667 });
    const toggle = page.getByRole('button', { name: 'Menu' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const mobileMenu = page.locator('#phone-menu');
    await expect(mobileMenu.getByRole('link', { name: 'WhatsApp community' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Contact us' })).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(mobileMenu).not.toBeVisible();
  });

  test('menu labels are white on the brand green', async ({ page }) => {
    await page.goto('/');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.getByRole('button', { name: 'Menu' }).click();
    const menu = page.locator('#phone-menu');
    await expect(menu).toHaveCSS('background-color', 'rgb(0, 101, 102)');
    await expect(menu.getByRole('link').first()).toHaveCSS('color', 'rgb(255, 255, 255)');
  });

  // Every menu link to a page on this site marks itself as the current page there,
  // so the menu highlights where the visitor is. /support-us is a redirect, not a page.
  for (const path of ['/tuesday-session/', '/songbook/', '/book-us/', '/whatsapp/', '/contact-us/']) {
    test(`the menu marks ${path} as the current page`, async ({ page }) => {
      await page.goto(path);
      const current = page.locator('.site-nav, #phone-menu').locator('a[aria-current="page"]');
      await expect(current.first()).toBeAttached();
      for (const link of await current.all()) {
        await expect(link).toHaveAttribute('href', path);
      }
    });
  }
});
