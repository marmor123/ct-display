# CT Display - AI Coding Instructions

Medical 3D viewer for CT/NIfTI volumes using VTK.js, React, TypeScript, and Zustand.

## Architecture Overview

### Core Patterns

**Tab-Isolated Viewports**: Each tab (`view-3d`, `view-slice`, `view-hu`, `view-segmentation`) has its own `ViewerManager` instance. All tabs render simultaneously but only the active one is visible. This preserves WebGL context and camera state when switching tabs.

```
App.tsx → MainLayout → IsolatedViewport → ViewerManager (per tab)
                            ↓
                     viewerRegistry (singleton)
```

**State Management**: `useViewerStore` (Zustand) holds:
- Shared data: `primaryVolume`, `volumeData` (vtkImageData), `segmentation`
- Per-tab isolated state: `viewStates[tabId]` with viewport mode, slice indices, window/level, presets

**VTK.js Integration**: `ViewerManager` subscribes to store changes and reactively updates VTK rendering. Non-serializable VTK objects (actors, mappers) are stored only in manager instances, not Zustand.

### Key Service Boundaries

| Service | Purpose |
|---------|---------|
| `volumeLoader.ts` | Loads NIfTI/DICOM via itk-wasm → vtkImageData |
| `ViewerManager.ts` | VTK rendering, camera, transfer functions |
| `ViewerRegistry.ts` | Global access to all ViewerManager instances |
| `segmentation/*` | TotalSegmentator mask loading, mesh generation |

### Data Flow

1. User drops file → `FileDropZone` → `loadVolume()`
2. itk-wasm parses file in web worker → vtkImageData
3. Store update: `setPrimaryVolume(metadata, vtkData)`
4. All `ViewerManager` instances react via Zustand subscription
5. VTK renders volume with current tab's preset/window-level

## Development Commands

```bash
npm run dev          # Start Vite dev server at localhost:5173
npm run test         # Vitest unit tests
npm run test:e2e     # Playwright E2E tests (launches dev server)
npm run test:e2e:ui  # Playwright UI mode for debugging
npm run build        # TypeScript check + Vite production build
```

## Project Conventions

### File Organization
- `src/app/tabs/` - Tab components (thin wrappers around IsolatedViewport)
- `src/app/layouts/` - Layout components
- `src/components/viewer/controls/` - Tab-specific control panels
- `src/services/render/` - VTK.js rendering logic (keep React-free)
- `src/services/segmentation/` - Segmentation processing
- `src/constants/` - Transfer function presets, anatomy categories
- `specs/` - Feature specifications with acceptance criteria

### Import Aliases
Use `@/` for `src/` imports: `import { useViewerStore } from '@/store/viewerStore'`

### VTK.js Patterns
- Import VTK modules individually: `import vtkVolume from '@kitware/vtk.js/Rendering/Core/Volume'`
- Use `vtkITKHelper.convertItkToVtkImage()` for itk-wasm → VTK conversion
- Store vtkImageData in Zustand (`volumeData`), but keep actors/mappers local to ViewerManager

### Transfer Functions
Presets defined in `src/constants/presets.ts` as control points: `{ x: HU, r, g, b, a }`. The `x` value is Hounsfield Units for CT data.

### Segmentation Files
TotalSegmentator outputs individual NIfTI files per structure (e.g., `liver.nii.gz`). The filename maps to structure ID via `anatomyCategories.ts`.

## itk-wasm Configuration

WASM pipelines are copied to `/itk/` at build time (see `vite.config.ts` staticCopy). Global config in `src/itkConfig.ts` sets pipeline URLs. The dev server requires COOP/COEP headers for SharedArrayBuffer.

## Testing Patterns

E2E tests in `e2e/` use Playwright. Tests run against `localhost:5173` (Playwright auto-starts dev server).

```typescript
// Example: Check UI element
await expect(page.getByRole('heading', { name: 'Medical 3D Viewer' })).toBeVisible();

// Example: Tab navigation
await page.locator('button:has-text("Slice Analysis")').click();
```

## Debugging

- `window.viewerRegistry` - Access all ViewerManager instances in browser console
- `RenderDebugPanel` component shows render loop stats
- ViewerManager logs: `[ViewerManager:view-3d] ...`

## Common Tasks

**Add new transfer function preset**: Edit `src/constants/presets.ts`, add to `PRESETS` array.

**Add new tab**: 
1. Add TabId to `src/store/viewerStore.ts`
2. Create tab component in `src/app/tabs/`
3. Add controls component in `src/components/viewer/controls/`
4. Register in `App.tsx` and `MainLayout.tsx` TABS array

**Extend segmentation support**: Add structure mappings to `src/constants/anatomyCategories.ts`.
