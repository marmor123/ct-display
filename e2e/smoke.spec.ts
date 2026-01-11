import { test, expect } from '@playwright/test';

test.describe('Application Smoke Check', () => {
  test('should load the home page and display title', async ({ page }) => {
    // Navigate to the root URL
    await page.goto('/');

    // Verify the title in the browser tab (optional, if configured in index.html)
    // await expect(page).toHaveTitle(/Medical 3D Viewer/);

    // Verify the main H1 header
    await expect(page.getByRole('heading', { name: 'Medical 3D Viewer' })).toBeVisible();

    // Verify the tab bar is present
    await expect(page.locator('button:has-text("3D View")')).toBeVisible();
    await expect(page.locator('button:has-text("Slice Analysis")')).toBeVisible();
    await expect(page.locator('button:has-text("HU Filtering")')).toBeVisible();
    
    // Verify initial state shows "No Volume Loaded"
    await expect(page.getByText('No Volume Loaded')).toBeVisible();
  });
});
