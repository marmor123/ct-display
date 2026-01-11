import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Volume Loading & Interaction', () => {
    test('should load CT scan and enable controls', async ({ page }) => {
        // Detect console errors
        page.on('console', msg => console.log(`BROWSER LOG: ${msg.text()}`));

        // 1. Initial State
        await page.goto('/');
        // Wait for app to load - check for header
        await expect(page.getByText('Medical 3D Viewer')).toBeVisible();
        // Initial state shows "No Volume Loaded"
        await expect(page.getByText('No Volume Loaded')).toBeVisible();

        // 2. Upload File
        // Use path relative to project root (CWD)
        const filePath = path.resolve('CT_Abdo.nii.gz');
        
        // Note: The input is hidden, so we target it by testId
        await page.getByTestId('file-upload-input').setInputFiles(filePath);

        // 3. Wait for Loading
        // You might see "Processing..." briefly
        // Eventually, the header should update with Volume dimensions
        // The default "No Volume Loaded" should disappear
        await expect(page.getByText('No Volume Loaded')).not.toBeVisible({ timeout: 30000 });
        
        // Check for "Volume: " text (part of the header string)
        const volumeText = page.getByText(/Volume: \d+x\d+x\d+/);
        await expect(volumeText).toBeVisible();
        console.log(`Volume Header: ${await volumeText.textContent()}`);

        // Small delay to ensure UI is interactive after heavy volume load
        await page.waitForTimeout(1000);

        // 4. Switch to Slice Analysis Tab
        await page.click('button:has-text("Slice Analysis")');
        await page.waitForTimeout(500);
        
        // 5. Verify Viewport Controls are active
        // Locate the Axial button (now visible in Slice tab)
        const axialBtn = page.getByRole('button', { name: 'Axial' });
        await expect(axialBtn).toBeVisible({ timeout: 5000 });
        await axialBtn.click();
        
        // Wait for state update - verify class change
        // "bg-primary" is used for active state in ViewportControls.tsx
        await expect(axialBtn).toHaveClass(/bg-primary/, { timeout: 5000 });

        // 6. Verify Slicing Slider
        // The slider appears when in MPR mode (Axial/Sagittal/Coronal)
        // Use a more specific selector if role='slider' is flaky
        const slider = page.locator('input[type="range"]');
        await expect(slider).toBeVisible({ timeout: 10000 });

        // 7. Manipulate Slider (optional Check)
        // We can just verify it has a reasonable max value (volume depth)
        const max = await slider.getAttribute('max');
        console.log(`Slice max index: ${max}`);
        expect(Number(max)).toBeGreaterThan(0);
    });
});
