import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

test.describe('Functional Verification', () => {
  
  test('Application loads without errors', async ({ page }) => {
    // Listen for console errors
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    
    // Wait for app to render
    await page.waitForSelector('h1:has-text("Medical 3D Viewer")');
    
    // Verify tabs are present
    await expect(page.locator('button:has-text("3D View")')).toBeVisible();
    await expect(page.locator('button:has-text("Slice Analysis")')).toBeVisible();
    await expect(page.locator('button:has-text("HU Filtering")')).toBeVisible();
    
    // Verify no critical errors
    const criticalErrors = errors.filter(e => 
      !e.includes('favicon') && 
      !e.includes('ResizeObserver') &&
      !e.includes('third-party')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('Tab switching works correctly', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('h1:has-text("Medical 3D Viewer")');
    
    // Default should be 3D View
    const activeTab3D = page.locator('button:has-text("3D View")');
    await expect(activeTab3D).toHaveAttribute('data-state', 'active');
    
    // Switch to Slice Analysis
    await page.click('button:has-text("Slice Analysis")');
    await page.waitForTimeout(200); // Allow for state update
    
    const sliceTab = page.locator('button:has-text("Slice Analysis")');
    await expect(sliceTab).toHaveAttribute('data-state', 'active');
    
    // Switch to HU Filtering
    await page.click('button:has-text("HU Filtering")');
    await page.waitForTimeout(200);
    
    const huTab = page.locator('button:has-text("HU Filtering")');
    await expect(huTab).toHaveAttribute('data-state', 'active');
    
    // Switch back to 3D
    await page.click('button:has-text("3D View")');
    await page.waitForTimeout(200);
    
    await expect(activeTab3D).toHaveAttribute('data-state', 'active');
  });

  test('ViewerManager instances are registered', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('h1:has-text("Medical 3D Viewer")');
    
    // Check registry through window global
    const registeredManagers = await page.evaluate(() => {
      return Object.keys((window as any).viewerRegistry?.managers || {});
    });
    
    expect(registeredManagers).toContain('view-3d');
    expect(registeredManagers).toContain('view-slice');
    expect(registeredManagers).toContain('view-hu');
  });

  test('Manager pause/resume state is correct on tab switch', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('h1:has-text("Medical 3D Viewer")');
    await page.waitForTimeout(300); // Allow initial setup
    
    // Check initial state - 3D should be active
    const states1 = await page.evaluate(() => {
      const registry = (window as any).viewerRegistry;
      if (!registry) return null;
      const managers = registry.managers;
      return {
        '3d': managers['view-3d']?.isPaused,
        'slice': managers['view-slice']?.isPaused,
        'hu': managers['view-hu']?.isPaused,
      };
    });
    
    expect(states1).toEqual({
      '3d': false,  // Active tab
      'slice': true, // Paused
      'hu': true,   // Paused
    });
    
    // Switch to Slice
    await page.click('button:has-text("Slice Analysis")');
    await page.waitForTimeout(300);
    
    const states2 = await page.evaluate(() => {
      const registry = (window as any).viewerRegistry;
      const managers = registry.managers;
      return {
        '3d': managers['view-3d']?.isPaused,
        'slice': managers['view-slice']?.isPaused,
        'hu': managers['view-hu']?.isPaused,
      };
    });
    
    expect(states2).toEqual({
      '3d': true,   // Paused now
      'slice': false, // Active
      'hu': true,   // Still paused
    });
  });
});
