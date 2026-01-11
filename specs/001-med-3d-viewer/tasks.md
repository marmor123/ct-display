---
description: "Task list template for feature implementation"
---

# Tasks: Medical 3D Viewer

**Input**: Design documents from `specs/001-med-3d-viewer/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure and install dependencies (React, Vite, VTK.js, itk-wasm, Zustand, Tailwind, Shadcn)
- [ ] T002 Configure Vite for itk-wasm static assets (vite-plugin-static-copy)
- [ ] T003 Set up Tailwind CSS and ShadcnUI theme
- [ ] T004 [P] Configure Vitest and Playwright testing environments

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [ ] T005 [P] Create `IViewerService` interface in `src/types/service.ts`
- [ ] T006 [P] Implement `useViewerStore` with Zustand in `src/store/viewerStore.ts`
- [ ] T007 Implement `ViewerManager` class scaffold (init/destroy) in `src/services/render/ViewerManager.ts`
- [ ] T008 [P] Integrate itk-wasm worker setup in `src/services/worker/itkConfig.ts`
- [ ] T009 Create basic `Viewport` React component utilizing `ViewerManager` in `src/components/viewer/Viewport.tsx`

**Checkpoint**: Foundation ready - minimal React app rendering a black VTK screen.

## Phase 3: User Story 1 - Core Volume Visualization (Priority: P1)

**Goal**: Load DICOM/NIfTI files and render them as a 3D volume with interactions.

**Independent Test**: Drag-and-drop a .nii.gz file; verify it renders in 3D and can be rotated.

### Implementation for User Story 1

- [ ] T010 [P] [US1] Implement `loadVolume` in `ViewerManager` using `itk-wasm` and `vtkXMLImageDataReader`/`vtkITKHelper`
- [ ] T011 [US1] Create `FileDropZone` component in `src/components/viewer/FileDropZone.tsx`
- [ ] T012 [US1] Connect DropZone to `useViewerStore` action `loadPrimaryVolume`
- [ ] T013 [US1] Implement Volume Rendering pipeline in `ViewerManager` (mapper, property, actor)
- [ ] T014 [US1] Configure default VTK interactor style (Trackball Camera) for Orbit/Zoom/Pan

## Phase 4: User Story 2 - Tissue Filtering & Transfer Functions (Priority: P1)

**Goal**: Apply "Bone", "Fat", "Soft Tissue" presets to filter the volume visibility.

**Independent Test**: Click "Bone" preset; soft tissue disappears, bones remain visible.

### Implementation for User Story 2

- [ ] T015 [P] [US2] Define Transfer Function presets (data structure) in `src/constants/presets.ts`
- [ ] T016 [P] [US2] Implement `setTransferFunctionPreset` in `ViewerManager`
- [ ] T017 [US2] Create functional `PresetSelector` UI component in `src/components/viewer/PresetSelector.tsx`
- [ ] T018 [US2] Connect UI to `useViewerStore` action `applyPreset`

## Phase 5: User Story 3 - Segmentation Overlay & Anatomy Toggles (Priority: P2)

**Goal**: Load TotalSegmentator NIfTI mask, map labels to names, and toggle visibility.

**Independent Test**: Load segmentation file; uncheck "Ribs" in sidebar; ribs disappear from 3D view.

### Implementation for User Story 3

- [ ] T019 [P] [US3] Create `TotalSegmentatorLabels` map in `src/constants/segmentation.ts`
- [ ] T020 [US3] Implement `loadSegmentation` in `ViewerManager` (parsing + color mapping)
- [ ] T021 [US3] Implement `setSegmentationVisibility` in `ViewerManager` (mask/opacity updates)
- [ ] T022 [P] [US3] Create `AnatomyTree` UI (Sidebar with search & grouping) in `src/components/viewer/AnatomyTree.tsx`
- [ ] T023 [US3] Create Sidebar Layout wrapping Viewport and AnatomyTree in `src/components/viewer/ViewerLayout.tsx`
- [ ] T024 [US3] Connect Anatomy toggles to `useViewerStore` actions

## Phase 6: Polish & Cross-Cutting

- [ ] T025 [P] Add loading indicators/spinners during file parsing
- [ ] T026 Handle edge cases (invalid files, empty segmentation)
- [ ] T027 Optimize large volume rendering (sample distance tuning)

