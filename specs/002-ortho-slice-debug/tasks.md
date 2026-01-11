# Tasks: Feature 002 - Ortho Slice Debug

**Status**: Completed
**Branch**: `002-ortho-slice-debug`

## Phase 1: Setup

- [x] T001 Install any missing types for VTK/ITK if necessary (likely already present) [./package.json]

## Phase 2: Foundational (Blocking)

- [x] T002 Update `IViewerService` interface definition [specs/002-ortho-slice-debug/contracts/IViewerService.ts]
- [x] T003 Update `useViewerStore` to include `viewportMode`, `sliceIndices` (x,y,z), and `windowLevel` [src/store/viewerStore.ts]
- [x] T004 Create `sliceUtils.ts` helper for calculating slicing planes/matrices [src/utils/sliceUtils.ts]

## Phase 3: User Story 1 - Robust Debugging Panel

**Goal**: Enable in-app debugging and environment status checking.
**Test**: Open Debug Panel, see COOP/COEP status and mock console logs.

- [x] T005 [P] [US1] Create `DebugPanel` component UI skeleton [src/components/debug/DebugPanel.tsx]
- [x] T006 [P] [US1] Implement `useDebugStore` or extensions to `useViewerStore` for log management [src/store/debugStore.ts]
- [x] T007 [US1] Implement console interception logic to feed logs to store [src/services/debug/logInterceptor.ts]
- [x] T008 [US1] Implement COOP/COEP status check util [src/utils/environment.ts]
- [x] T009 [US1] Integrate `DebugPanel` into `App.tsx` or `Layout.tsx` [src/App.tsx]

## Phase 4: User Story 2 - Orthogonal Slice Views (MPR)

**Goal**: View 2D slices of the volume in 3 anatomical planes.
**Test**: Load volume, switch to Axial, scroll through slices, adjust Window/Level.

- [x] T010 [P] [US2] Create `ViewportControls` component (Mode toggle, Slice slider) [src/components/viewer/ViewportControls.tsx]
- [x] T011 [US2] Connect `ViewportControls` to `useViewerStore` actions [src/components/viewer/ViewportControls.tsx]
- [x] T012 [US2] Refactor `ViewerManager` to manage 2D render pipeline state (pipelines map) [src/services/render/ViewerManager.ts]
- [x] T013 [US2] Implement `setupMPRPipelines` in `ViewerManager` (Reslice, Mapper, Actor) [src/services/render/ViewerManager.ts]
- [x] T014 [US2] Implement `setViewportMode` logic in `ViewerManager` (camera/interactor switching) [src/services/render/ViewerManager.ts]
- [x] T015 [US2] Implement `setSliceIndex` to update `vtkImageReslice` matrices [src/services/render/ViewerManager.ts]
- [x] T016 [US2] Implement `vtkInteractorStyleImage` setup and standard bindings (Left: Window/Level, Right: Pan/Zoom) [src/services/render/ViewerManager.ts]
- [x] T017 [US2] Implement scroll wheel handler to update slice index [src/services/render/ViewerManager.ts]
- [x] T018 [US2] Implement `setWindowLevel` and sync UI with `vtkImageProperty` [src/services/render/ViewerManager.ts]
- [x] T019 [US2] Add visual overlay for current Slice Index/Window Level [src/components/viewer/ViewerOverlay.tsx]

## Phase 5: Polish & Cross-Cutting

- [x] T020 Verify memory cleanup when cleaning up `ViewerManager` (destroy reslice objects) [src/services/render/ViewerManager.ts]
- [x] T021 Ensure correct aspect ratio handling for non-cubic voxels [src/services/render/ViewerManager.ts]
- [x] T022 Style `DebugPanel` and `ViewportControls` with Tailwind [src/components/debug/DebugPanel.tsx]

## Dependencies

- Phase 2 (Store updates) blocks Phase 3 and 4.
- T012 (Refactor) blocks other ViewerManager tasks.
- US1 (Debug) and US2 (MPR) can be developed in parallel after Phase 2.

## Parallel Execution Examples

- **Developer A**: Work on Phase 3 (Debug Panel) - T005, T006, T007.
- **Developer B**: Work on Phase 4 UI (ViewportControls) - T010, T011.
- **Developer C**: Work on Phase 4 Core (ViewerManager) - T012, T013, T014.

## Implementation Strategy

1.  **MVP 1 (Debug)**: Get the Debug Panel working first. It helps debug the complex rendering tasks later.
2.  **MVP 2 (State)**: Update the store to support the new modes.
3.  **MVP 3 (Core Rendering)**: Implement the VTK pipeline changes to see *something* in 2D.
4.  **MVP 4 (Interaction)**: Connect the UI controls and mouse interactions.
