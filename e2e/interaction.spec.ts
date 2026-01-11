import { test, expect } from '@playwright/test';

test.describe('UI Interactions', () => {
  test('should switch between tabs', async ({ page }) => {
    await page.goto('/');

    // Verify initial state - 3D View is active
    await expect(page.locator('button[data-state="active"]:has-text("3D View")')).toBeVisible();
    
    // Click on Slice Analysis tab
    await page.click('button:has-text("Slice Analysis")');
    await page.waitForTimeout(200);
    
    // Verify Slice Analysis is now active
    await expect(page.locator('button[data-state="active"]:has-text("Slice Analysis")')).toBeVisible();
    await expect(page.locator('button[data-state="inactive"]:has-text("3D View")')).toBeVisible();
    
    // Click on HU Filtering tab
    await page.click('button:has-text("HU Filtering")');
    await page.waitForTimeout(200);
    
    // Verify HU Filtering is now active
    await expect(page.locator('button[data-state="active"]:has-text("HU Filtering")')).toBeVisible();
    await expect(page.locator('button[data-state="inactive"]:has-text("Slice Analysis")')).toBeVisible();
    
    // Switch back to 3D View
    await page.click('button:has-text("3D View")');
    await page.waitForTimeout(200);
    
    // Verify 3D View is active again
    await expect(page.locator('button[data-state="active"]:has-text("3D View")')).toBeVisible();
  });
});
