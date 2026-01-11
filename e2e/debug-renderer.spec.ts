import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Renderer Debug', () => {
    test('should verify correct actor visibility when switching modes', async ({ page }) => {
        // 1. Load Volume on 3D Tab (default)
        await page.goto('/');
        
        const fileInput = page.getByTestId('file-upload-input');
        const filePath = path.resolve(process.cwd(), 'CT_Abdo.nii.gz');
        await fileInput.setInputFiles(filePath);
        
        // Wait for volume to load
        await expect(page.getByText(/Volume: \d+x\d+x\d+/)).toBeVisible({ timeout: 10000 });

        // 2. Initial State Check (3D)
        console.log('--- Checking 3D State ---');
        let debugState = await page.evaluate(() => {
            const registry = (window as any).viewerRegistry;
            const mgr = registry?.managers?.['view-3d'];
            if (!mgr) return { error: 'Manager not found' };
            
            const ren = mgr.genericRenderWindow?.getRenderer();
            if (!ren) return { error: 'Renderer not found' };
            
            const vols = ren.getVolumes();
            const props = ren.getViewProps();
            
            return {
                mode: mgr.currentMode,
                volumeCount: vols.length,
                propCount: props.length,
                isPaused: mgr.isPaused
            };
        });
        
        console.log('3D State:', debugState);
        expect(debugState.mode).toBe('3d');
        expect(debugState.volumeCount).toBeGreaterThan(0);
        expect(debugState.isPaused).toBe(false);

        // 3. Switch to Slice Analysis Tab
        await page.click('button:has-text("Slice Analysis")');
        await page.waitForTimeout(500); // Wait for transition

        // 4. Verify Slice Tab State (Axial by default)
        console.log('--- Checking Slice Tab State ---');
        debugState = await page.evaluate(() => {
            const registry = (window as any).viewerRegistry;
            const mgr = registry?.managers?.['view-slice'];
            if (!mgr) return { error: 'Slice Manager not found' };
            
            const ren = mgr.genericRenderWindow?.getRenderer();
            if (!ren) return { error: 'Renderer not found' };
            
            const vols = ren.getVolumes();
            const props = ren.getViewProps();
            
            return {
                mode: mgr.currentMode,
                volumeCount: vols.length,
                propCount: props.length,
                isPaused: mgr.isPaused,
                hasImageActor: mgr.imageActor ? props.includes(mgr.imageActor) : false
            };
        });

        console.log('Slice Tab State:', debugState);
        
        // CRITICAL CHECKS
        expect(debugState.mode).toBe('axial');
        expect(debugState.volumeCount).toBe(0); // Should be ZERO 3D volumes in slice mode
        expect(debugState.isPaused).toBe(false); // Should be active now
        expect(debugState.hasImageActor).toBe(true); // Should have 2D image actor
    });

    test('should handle tab switching with volume loaded', async ({ page }) => {
        await page.goto('/');
        
        // 1. Load Volume first
        const fileInput = page.getByTestId('file-upload-input');
        const filePath = path.resolve(process.cwd(), 'CT_Abdo.nii.gz');
        await fileInput.setInputFiles(filePath);
        
        await expect(page.getByText(/Volume: \d+x\d+x\d+/)).toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(1000);

        // 2. Switch to Slice Tab
        await page.click('button:has-text("Slice Analysis")');
        await page.waitForTimeout(500);

        // 3. Verify Slice Tab has proper state
        console.log('--- Checking Slice After Load ---');
        const sliceState = await page.evaluate(() => {
            const registry = (window as any).viewerRegistry;
            const mgr = registry?.managers?.['view-slice'];
            if (!mgr) return { error: 'Slice Manager not found' };
            
            return {
                mode: mgr.currentMode,
                isPaused: mgr.isPaused,
                hasImage: !!mgr.primaryImage,
                hasReslice: !!mgr.imageReslice
            };
        });

        console.log('Slice State:', sliceState);
        expect(sliceState.mode).toBe('axial');
        expect(sliceState.isPaused).toBe(false);
        expect(sliceState.hasImage).toBe(true);
        expect(sliceState.hasReslice).toBe(true);
        
        // 4. Switch to HU Tab
        await page.click('button:has-text("HU Filtering")');
        await page.waitForTimeout(500);
        
        // 5. Verify HU Tab is in 3D mode
        const huState = await page.evaluate(() => {
            const registry = (window as any).viewerRegistry;
            const mgr = registry?.managers?.['view-hu'];
            if (!mgr) return { error: 'HU Manager not found' };
            
            const ren = mgr.genericRenderWindow?.getRenderer();
            const vols = ren?.getVolumes() || [];
            
            return {
                mode: mgr.currentMode,
                isPaused: mgr.isPaused,
                volumeCount: vols.length
            };
        });

        console.log('HU State:', huState);
        expect(huState.mode).toBe('3d');
        expect(huState.isPaused).toBe(false);
        expect(huState.volumeCount).toBeGreaterThan(0);
    });
});
