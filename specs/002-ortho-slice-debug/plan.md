# Implementation Plan - Feature 002: Ortho Slice Debug

**Branch**: `002-ortho-slice-debug` | **Date**: `2023-10-27` | **Spec**: `specs/002-ortho-slice-debug/spec.md`

## Summary

Implement Multi-Planar Reconstruction (MPR) viewing modes (Axial, Sagittal, Coronal) and a robust debug panel for examining application state and logs.

## Technical Context

**Language/Version**: TypeScript 5.0
**Primary Dependencies**: `@kitware/vtk.js`, `react`, `zustand`, `tailwindcss`
**Storage**: Client-side memory (Zustand), Browser IndexedDB (via ITK Wasm if needed)
**Testing**: Manual Verification (Quickstart), potential future Playwright
**Target Platform**: Modern Web Browser (Chrome/Edge/Firefox) with WebGL support
**Project Type**: React Web Application (Vite)
**Performance Goals**: 60fps slicing interaction, <100ms switch time between views.
**Constraints**: Single Viewport architecture (swap content, don't split screen).

## Constitution Check

**Constraint Analysis**:
- [x] **No Breaking Changes**: Features are additive. Default remains 3D.
- [x] **Performance**: 2D slicing is lighter than volume rendering.
- [x] **TypeScript**: All new code will be strictly typed.
- [x] **Tailwind**: UI components will use utility classes.

## Architecture & Design

### Components
1.  **DebugPanel**: Floating/Sidebar overlay.
    -   *Props*: `isOpen`, `onClose`.
    -   *State*: Local state for logs.
2.  **ViewportControls**: Overlay on the viewer.
    -   *Features*: Toggle 2D/3D, specific plane selectors, slider for slice index.

### Data Model
New Store Slices (`useViewerStore`):
-   `mode`: 'volume' | 'axial' | 'sagittal' | 'coronal'
-   `sliceIndexes`: { x: number, y: number, z: number }
-   `windowLevel`: { width: number, level: number }

### Rendering Pipeline
-   **3D Mode**: `vtkVolume` + `vtkVolumeMapper` (Existing).
-   **2D Mode**: `vtkImageSlice` + `vtkImageMapper` + `vtkImageReslice`.
-   **Switching**:
    -   On mode change:
        -   Remove Volume Actor / Add Image Actor.
        -   Update Camera (Parallel projection for 2D, restore Perspective for 3D).
        -   Update Interactor Style (`vtkInteractorStyleImage` vs `vtkInteractorStyleTrackballCamera`).

## Phase Breakdown

### Phase 1: State & UI Skeleton
**Objective**: Create the control surfaces and data structures.
1.  Extend `IViewerService` interface.
2.  Update `useViewerStore` with new fields.
3.  Implement `DebugPanel` (mocked logs to start).
4.  Implement `ViewportControls` (UI only).

### Phase 2: ViewerManager Refactor (Core)
**Objective**: Enable 2D slicing in the rendering engine.
1.  Import `vtkImageReslice`, `vtkImageMapper`, `vtkImageSlice`.
2.  Implement `setupMPRPipelines()` in `ViewerManager`.
3.  Implement `setViewportMode()` logic (Actor swapping, Camera update).
4.  Implement `setSliceIndex()` logic.

### Phase 3: Integration & Interaction
**Objective**: Connect UI to Core and polish.
1.  Connect `ViewportControls` store updates to `ViewerManager` calls.
2.  Bind `vtkInteractorStyleImage` events to Store (sync Window/Level).
3.  Finalize `DebugPanel` console interception.

### Phase 4: Verification
1.  Test DICOM loading.
2.  Test Mode switching (3D <-> Axial).
3.  Test Slicing performance.
4.  Verify Debug Panel logs COOP headers.

## Gate Checks
- [ ] **Type safety**: No `any` without justification.
- [ ] **Performance**: Slicing happens at >30fps on standard hardware.
- [ ] **Usability**: UI controls are visible and intuitive (icons).
