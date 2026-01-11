# Quickstart: Epicardial Fat Display

**Feature**: 006-epicardial-fat-display  
**Date**: January 9, 2026

## Prerequisites

- Node.js 18+ and npm
- Existing ct-display project with feature 005 (Segmentation) functional
- CT scan in NIfTI format
- TotalSegmentator heartchambers_highres output files

## Generate Heart Chamber Segmentations

Run TotalSegmentator on your CT scan with the heart chambers task:

```bash
# Install TotalSegmentator if needed
pip install TotalSegmentator

# Generate heart chamber segmentations
totalsegmentator -i CT_scan.nii.gz -o heart_segmentations --task heartchambers_highres
```

This produces 7 files in `heart_segmentations/`:
- `myocardium.nii.gz`
- `atrium_left.nii.gz`, `atrium_right.nii.gz`
- `ventricle_left.nii.gz`, `ventricle_right.nii.gz`
- `aorta.nii.gz`
- `pulmonary_artery.nii.gz`

## Development Setup

```bash
# Navigate to project
cd ct-display

# Install dependencies (if not already done)
npm install

# Start development server
npm run dev
```

## Using the Feature

### 1. Load CT Volume

1. Open the app at `http://localhost:5173`
2. Drag and drop your CT NIfTI file (e.g., `CT_scan.nii.gz`) onto the viewer

### 2. Navigate to Cardiac Fat Analysis Tab

1. Click the "Cardiac Fat" tab (5th tab)
2. The tab shows an empty viewport with controls panel

### 3. Load Heart Segmentations

1. Select all 7 heart chamber `.nii.gz` files from the `heart_segmentations/` folder
2. Drag and drop them onto the Cardiac Fat tab viewport
3. Wait for mesh generation (progress indicator shown)
4. Heart chambers appear as colored 3D meshes

### 4. Enable Fat Display

1. In the controls panel, toggle "Show Fat" ON
2. Fat tissue (-190 to -30 HU) renders as yellow-orange volume
3. Adjust "Fat Opacity" slider for transparency

### 5. Constrain to Heart Region

1. Toggle "Heart Region Only" ON
2. Only fat near the heart is displayed
3. Adjust "Margin" slider (default 15mm) to expand/contract region
4. Toggle "Show Boundary" to see wireframe outline

### 6. Adjust HU Thresholds

1. Use "Lower HU" slider to adjust minimum (default: -190)
2. Use "Upper HU" slider to adjust maximum (default: -30)
3. Click "Reset Defaults" to restore standard fat range

### 7. Change Display Mode

- **Volume Render**: Semi-transparent volumetric display (default)
- **Surface Mesh**: Opaque 3D surface of fat tissue

### 8. Export Fat Mask

1. Configure desired settings (HU range, constraint)
2. Click "Export Fat Mask" button
3. Download the binary NIfTI file

## Controls Reference

| Control | Description |
|---------|-------------|
| Show Fat | Toggle fat volume visibility |
| Fat Opacity | Transparency (0-100%) |
| Lower HU / Upper HU | Fat detection range |
| Heart Region Only | Constrain fat to pericardial area |
| Margin | Dilation distance around heart (mm) |
| Show Boundary | Display wireframe around constraint region |
| Show Excluded | Show filtered-out fat in gray |
| Display Mode | Volume render vs surface mesh |
| Export Fat Mask | Download binary NIfTI |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `F` | Toggle fat display |
| `B` | Toggle boundary outline |
| `R` | Reset camera |
| `Escape` | Hide all structures |

## Troubleshooting

### No fat visible
- Check HU range includes your scanner's fat values
- Verify CT volume is loaded
- Try disabling constraint to see all fat

### Missing heart structures
- Partial loading is allowed - check warnings panel
- Ensure files match TotalSegmentator naming convention

### Performance issues
- Reduce margin (smaller dilation = faster computation)
- Switch to Surface Mesh mode
- Close other GPU-intensive applications

## Running Tests

```bash
# Unit tests
npm run test

# E2E tests (starts dev server automatically)
npm run test:e2e

# E2E with UI for debugging
npm run test:e2e:ui
```

## File Structure

```
src/
├── app/tabs/CardiacFatTab.tsx           # Tab component
├── components/viewer/controls/
│   └── CardiacFatControls.tsx           # Control panel
├── services/cardiacFat/
│   ├── CardiacFatManager.ts             # VTK rendering
│   ├── heartRegionConstraint.ts         # Mask computation
│   └── fatExporter.ts                   # NIfTI export
├── types/cardiacFat.ts                  # Type definitions
└── workers/dilationWorker.ts            # Background dilation
```
