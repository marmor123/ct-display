import { test, expect } from '@playwright/test';

test.describe('Tabbed Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should default to 3D View tab', async ({ page }) => {
    // Check tab button active state
    const tab3d = page.getByRole('button', { name: '3D View' });
    await expect(tab3d).toHaveClass(/bg-primary/);

    // Check IsolatedViewport visibility overlay
    // The overlay text "Tab: view-3d (Active)" is in IsolatedViewport
    await expect(page.getByText('Tab: view-3d (Active)')).toBeVisible();
    await expect(page.getByText('Tab: view-slice (Active)')).not.toBeVisible();
  });

  test('should switch between tabs and update context', async ({ page }) => {
    // Click Slice View
    await page.getByRole('button', { name: 'Slice Analysis' }).click();

    // Verify Active State
    await expect(page.getByRole('button', { name: 'Slice Analysis' })).toHaveClass(/bg-primary/);
    await expect(page.getByText('Tab: view-slice (Active)')).toBeVisible();
    
    // Verify 3D view is now hidden (but exists in DOM)
    // The text 'Tab: view-3d (Paused)' exists but is inside an invisible container
    await expect(page.getByText('Tab: view-3d (Paused)')).toBeHidden();
  });

  test('should maintain independent state per tab', async ({ page }) => {
    // 1. Initial State: 3D View
    await expect(page.getByText('Tab: view-3d (Active)')).toBeVisible();
    
    // 2. Switch to Slice View
    await page.getByRole('button', { name: 'Slice Analysis' }).click();
    await expect(page.getByText('Tab: view-slice (Active)')).toBeVisible();

    // 3. Switch to HU Filtering
    await page.getByRole('button', { name: 'HU Filtering' }).click();
    await expect(page.getByText('Tab: view-hu (Active)')).toBeVisible();
    
    // 4. Verify original view is hidden
    await expect(page.getByText('Tab: view-slice (Paused)')).toBeHidden();
  });
});
