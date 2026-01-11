# Tasks: Epicardial Fat Display

**Input**: Design documents from `/specs/006-epicardial-fat-display/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓

**Tests**: Not explicitly requested in feature specification. Tests are NOT included in this task breakdown.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and type definitions

- [X] T001 Create cardiac fat type definitions in src/types/cardiacFat.ts (HeartChamberId, HUThresholdRange, HeartRegionConstraint, FatDisplayMode, CardiacFatState, GPUAdaptiveState)
- [X] T002 [P] Extend anatomyCategories.ts with HEART_CHAMBERS category and heartchambers_highres structure mappings in src/constants/anatomyCategories.ts
- [X] T003 [P] Create CardiacFatTab.tsx shell component in src/app/tabs/CardiacFatTab.tsx (uses IsolatedViewport pattern)
- [X] T004 Register CardiacFatTab as 5th tab in src/App.tsx TABS array and src/app/layouts/MainLayout.tsx navigation

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T005 Extend viewerStore.ts with cardiacFat state slice (CardiacFatState + CardiacFatActions) in src/store/viewerStore.ts
- [X] T006 [P] Create Web Worker for mask computations (union + dilation) in src/workers/dilationWorker.ts
- [X] T007 Create CardiacFatManager.ts service class shell with ICardiacFatService interface in src/services/cardiacFat/CardiacFatManager.ts
- [X] T008 [P] Create cardiacFat service index.ts with exports in src/services/cardiacFat/index.ts

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Display Heart Chambers with Epicardial Fat Overlay (Priority: P1) 🎯 MVP

**Goal**: Visualize heart chambers and fat tissue together in a combined 3D view with HU thresholding

**Independent Test**: Load CT with heart chamber segmentations, enable fat display, verify both heart meshes and fat volume are visible, camera controls work

### Implementation for User Story 1

- [X] T009 [US1] Implement heartChamberLoader.ts to detect and load heartchambers_highres NIfTI files in src/services/segmentation/heartChamberLoader.ts
- [X] T010 [US1] Implement heart chamber mesh generation (reuse marching cubes from meshGenerator.ts) in CardiacFatManager.ts
- [X] T011 [US1] Implement fatThreshold.ts with HU-based transfer function generation (yellow-orange color, opacity control) in src/services/cardiacFat/fatThreshold.ts
- [X] T012 [US1] Implement fat volume rendering in CardiacFatManager.ts (vtkVolumeMapper with dynamic transfer function from T011)
- [X] T013 [US1] Implement combined rendering pipeline in CardiacFatManager.ts (heart meshes + fat volume in same renderer, spatial alignment)
- [X] T014 [US1] Create CardiacFatControls.tsx with basic controls (fat toggle, chamber visibility toggles) in src/components/viewer/controls/CardiacFatControls.tsx
- [X] T015 [US1] Wire CardiacFatTab.tsx to use CardiacFatManager and CardiacFatControls
- [X] T016 [US1] Add file drop handling for heart chamber segmentation files in CardiacFatTab.tsx (extend SegmentationDropZone or create HeartChamberDropZone)

**Checkpoint**: User Story 1 complete - users can see heart chambers and fat together, rotate/zoom the view

---

## Phase 4: User Story 2 - Adjust Fat Detection Parameters (Priority: P1)

**Goal**: Interactive HU threshold sliders with real-time fat visualization updates

**Independent Test**: Adjust HU sliders, verify fat volume updates in <500ms, reset button returns to defaults, validation prevents invalid ranges

### Implementation for User Story 2

- [X] T017 [US2] Add HU threshold range slider component (lower/upper bounds, dual-thumb slider) to CardiacFatControls.tsx
- [X] T018 [US2] Implement real-time transfer function updates when HU range changes in CardiacFatManager.ts (debounced, <500ms)
- [X] T019 [US2] Add HU validation (lower < upper) with error message display in CardiacFatControls.tsx
- [X] T020 [US2] Add "Reset to Default" button for HU thresholds (-190 to -30) in CardiacFatControls.tsx
- [X] T021 [US2] Add store actions for setFatHUThreshold and resetFatHUThreshold in viewerStore.ts

**Checkpoint**: User Story 2 complete - researchers can fine-tune fat detection parameters interactively

---

## Phase 5: User Story 3 - Constrain Fat Display to Heart Region (Priority: P2)

**Goal**: Spatial constraint limiting fat display to pericardial region with configurable margin

**Independent Test**: Enable heart region constraint, verify only fat near heart is visible, adjust margin slider and see region expand/contract

### Implementation for User Story 3

- [X] T022 [US3] Implement heartRegionConstraint.ts with union mask generation from heart chambers in src/services/cardiacFat/heartRegionConstraint.ts
- [X] T023 [US3] Implement spherical dilation algorithm in dilationWorker.ts (convert marginMm to voxels using spacing)
- [X] T024 [US3] Implement masked volume generation (set voxels outside dilated mask to -1000 HU air) in heartRegionConstraint.ts
- [X] T025 [US3] Add constraint toggle and margin slider (default 15mm) to CardiacFatControls.tsx
- [X] T026 [US3] Wire constraint changes through CardiacFatManager.ts to trigger mask recomputation and volume update
- [X] T027 [US3] Add progress indicator during mask computation (isComputingMask state from store)
- [X] T028 [US3] Add warning message when heart segmentation is not loaded but constraint is enabled

**Checkpoint**: User Story 3 complete - clinicians can isolate epicardial fat from other thoracic adipose tissue

---

## Phase 6: User Story 4 - Toggle Between Display Modes (Priority: P2)

**Goal**: Multiple visualization styles (volume render, surface mesh) with opacity and color controls

**Independent Test**: Switch between Volume Render and Surface Mesh modes, adjust opacity slider, verify visual changes

### Implementation for User Story 4

- [X] T029 [US4] Implement fat surface mesh generation (marching cubes on thresholded + constrained volume) in CardiacFatManager.ts
- [X] T030 [US4] Add display mode selector (Volume Render / Surface Mesh dropdown) to CardiacFatControls.tsx
- [X] T031 [US4] Implement mode switching logic in CardiacFatManager.ts (swap between vtkVolume and vtkActor)
- [X] T032 [US4] Add opacity slider (0-100%) to CardiacFatControls.tsx
- [X] T033 [US4] Add fat color picker (default yellow-orange) to CardiacFatControls.tsx (optional, can use preset colors)

**Checkpoint**: User Story 4 complete - users have flexible visualization options

---

## Phase 7: User Story 5 - Export Fat Region for Analysis (Priority: P3)

**Goal**: Export detected fat mask as NIfTI file for downstream analysis

**Independent Test**: Click Export Fat Mask, verify NIfTI file downloads, file can be opened in other viewers

### Implementation for User Story 5

- [X] T034 [US5] Implement fatExporter.ts using itk-wasm writeImage to generate NIfTI binary mask in src/services/cardiacFat/fatExporter.ts
- [X] T035 [US5] Add "Export Fat Mask" button to CardiacFatControls.tsx
- [X] T036 [US5] Implement file download trigger with naming convention (includes source filename, HU range, constraint status)
- [X] T037 [US5] Handle export when constraint is active (export only constrained region) vs disabled (export all fat)

**Checkpoint**: User Story 5 complete - researchers can export fat regions for quantitative analysis

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories (FR-016 to FR-019)

- [X] T038 Implement GPU capability detection (MAX_TEXTURE_SIZE, deviceMemory heuristics) in CardiacFatManager.ts
- [X] T039 Implement frame rate monitoring and adaptive quality degradation (downgrade if <30fps) in CardiacFatManager.ts
- [X] T040 Add user notification for reduced quality mode (FR-017) in CardiacFatControls.tsx
- [X] T041 Implement boundary outline wireframe rendering (marching cubes on dilated mask, wireframe actor) in CardiacFatManager.ts (FR-018)
- [X] T042 Add boundary outline toggle to CardiacFatControls.tsx (FR-018)
- [X] T043 Implement excluded fat display (gray color for fat outside constraint) in CardiacFatManager.ts (FR-019)
- [X] T044 Add excluded fat toggle to CardiacFatControls.tsx (FR-019)
- [X] T045 Add informational messages for edge cases (no fat detected, partial structures loaded, non-cardiac scan) in CardiacFatControls.tsx
- [X] T046 Run quickstart.md validation - verify all developer scenarios work end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - US1 (P1) → US2 (P1) can proceed in sequence (US2 depends on fat rendering from US1)
  - US3 (P2) depends on US1 (needs heart structures + fat volume)
  - US4 (P2) depends on US1 (needs fat rendering infrastructure)
  - US5 (P3) depends on US1 and US3 (needs fat volume, optionally constrained)
- **Polish (Phase 8)**: Depends on US1-US4 being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - MVP, no dependencies on other stories
- **User Story 2 (P1)**: Depends on US1 T011-T015 (needs fat rendering to adjust)
- **User Story 3 (P2)**: Depends on US1 (needs heart structures loaded)
- **User Story 4 (P2)**: Depends on US1 (needs fat rendering infrastructure)
- **User Story 5 (P3)**: Depends on US1, benefits from US3 (constraint-aware export)

### Within Each User Story

- Models/types before services
- Services before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

**Phase 1 (Setup):**
- T002 and T003 can run in parallel after T001

**Phase 2 (Foundational):**
- T006 and T008 can run in parallel with T005 and T007

**Phase 3 (US1):**
- T009 (loader) and T011 (transfer functions) can start in parallel
- T014 (controls UI) can start while T012-T013 (rendering) are in progress

**Phase 5 (US3):**
- T022 (union), T023 (dilation) implementation can be parallelized
- T025 (UI) can start while T022-T024 are in progress

**Phase 8 (Polish):**
- T038 + T039 (GPU adaptation)
- T041 + T042 (boundary outline)
- T043 + T044 (excluded fat)

---

## Parallel Example: User Story 1

```bash
# Day 1: Foundation + parallel starts
T009 (heartChamberLoader.ts) ──┐
                               ├── T010 (heart mesh generation)
T011 (fatThreshold.ts) ────────┘
                               │
T014 (controls UI) ────────────┤
                               ▼
# Day 2: Core rendering
T012 (fat volume render) → T013 (combined pipeline)
                               │
                               ▼
# Day 3: Integration
T015 (wire tab) → T016 (file drop)
```

---

## Implementation Strategy

### MVP Scope (Recommended First Delivery)
Complete **Phase 1 + Phase 2 + Phase 3 (User Story 1)** for minimum viable product:
- Types and store infrastructure
- Heart chamber loading and mesh display
- Basic fat volume rendering with HU thresholding
- Combined 3D view with camera controls

This delivers core value: visualizing heart + fat together.

### Incremental Delivery
1. **MVP**: US1 - See heart and fat together
2. **+US2**: Fine-tune fat detection (same priority, quick addition)
3. **+US3**: Clinical relevance with constraint (distinguishes epicardial from other fat)
4. **+US4**: Visualization flexibility
5. **+US5**: Research export capability
6. **+Polish**: Production quality with GPU adaptation

### Risk Mitigation
- **Highest risk**: Dilation performance (T023) - test with large volumes early
- **Integration risk**: VTK volume + mesh rendering (T013) - prototype early
- **UX risk**: Transfer function tuning (T011, T018) - iterate on defaults

---

## Task-to-Requirement Mapping

| Requirement | Tasks |
|-------------|-------|
| FR-001 (5th tab) | T003, T004, T015 |
| FR-002 (HU thresholding) | T011, T012 |
| FR-003 (HU controls) | T017 |
| FR-004 (real-time updates) | T018 |
| FR-005 (spatial alignment) | T013 |
| FR-006 (heart structures) | T002, T009, T010 |
| FR-007 (constraint toggle) | T025, T026 |
| FR-008 (margin dilation) | T022, T023, T024, T025 |
| FR-009 (display modes) | T029, T030, T031 |
| FR-010 (opacity) | T032 |
| FR-011 (fat color) | T011, T033 |
| FR-012 (independent visibility) | T014 |
| FR-013 (export) | T034, T035, T036, T037 |
| FR-014 (validation) | T019 |
| FR-015 (messages) | T028, T045 |
| FR-016 (GPU detection) | T038 |
| FR-017 (graceful degradation) | T039, T040 |
| FR-018 (boundary outline) | T041, T042 |
| FR-019 (excluded fat display) | T043, T044 |
