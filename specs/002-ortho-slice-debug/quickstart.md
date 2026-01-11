# Quickstart: 002-ortho-slice-debug

## Verification Steps

1. **Start the Dev Server**
   ```bash
   npm run dev
   ```

2. **Load a CT Scan**
   - Drag and drop a DICOM folder or `.nrrd` file.
   - Confirm 3D volume renders initially.

3. **Verify Debug Panel**
   - Click "Tools" -> "Debug Panel" (or keyboard shortcut if added).
   - Confirm panel opens.
   - Trigger a console log (e.g., toggle a setting) and see it appear in the panel.
   - Check headers section for `Cross-Origin-Opener-Policy`.

4. **Verify MPR Slicing**
   - Click the "2D/3D" toggle or Mode dropdown.
   - Select "Axial".
   - Confirm view changes to a 2D grayscale slice.
   - Use the slider at the bottom to scrub through slices.
   - Confirm "Left Click Drag" changes brightness/contrast.

5. **Verify Interaction Switch**
   - Switch back to 3D.
   - Confirm Left Click rotates.
