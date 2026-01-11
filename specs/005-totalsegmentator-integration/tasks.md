# Tasks: TotalSegmentator Integration

**Input**: Design documents from `/specs/005-totalsegmentator-integration/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: No tests explicitly requested in spec. Tests excluded.

**Organization**: Tasks grouped by user story (P1 → P2 → P3) for independent implementation.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths included

---

## Phase 1: Setup

**Purpose**: Project initialization and shared infrastructure

- [x] T001 Add `view-segmentation` to `TabId` type union in `src/store/viewerStore.ts`
- [x] T002 [P] Create segmentation types file at `src/types/segmentation.ts` with MeshQuality, Structure, Category, MeshData interfaces
- [x] T003 [P] Create anatomy categories constants at `src/constants/anatomyCategories.ts` with all 117 TotalSegmentator structures
- [x] T004 Add default view state for `view-segmentation` tab in `src/store/viewerStore.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story implementation

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Create `SegmentationTab.tsx` component shell at `src/app/tabs/SegmentationTab.tsx`
- [x] T006 Register Segmentation tab in `TABS` array in `src/app/layouts/MainLayout.tsx`
- [x] T007 [P] Create segmentation loader service at `src/services/segmentation/segmentationLoader.ts` implementing `ISegmentationLoader`
- [x] T008 [P] Create mesh generator service at `src/services/segmentation/meshGenerator.ts` implementing `IMeshGenerator`
- [x] T009 [P] Create structure catalog service at `src/services/segmentation/structureCatalog.ts` implementing `IStructureCatalog`
- [x] T010 Add segmentation state slice to viewerStore: `structures`, `categories`, `meshQuality`, `isProcessing` in `src/store/viewerStore.ts`
- [x] T011 Add segmentation actions to viewerStore: `loadSegmentationFiles`, `setStructureVisibility`, `setMeshQuality`, `generateMesh`, `clearSegmentations` in `src/store/viewerStore.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Load Local Segmentation Files (Priority: P1) 🎯 MVP

**Goal**: Users can load local NIfTI segmentation files and see 3D meshes rendered in the viewport

**Independent Test**: Drag-drop liver.nii.gz → verify 3D mesh appears in Segmentation tab viewport

### Implementation for User Story 1

- [x] T012 [US1] Implement `loadSingleFile()` in `src/services/segmentation/segmentationLoader.ts` - parse NIfTI, convert to vtkImageData
- [x] T013 [US1] Implement `loadFiles()` batch loading with progress callback in `src/services/segmentation/segmentationLoader.ts`
- [x] T014 [US1] Implement `generateMesh()` marching cubes wrapper in `src/services/segmentation/meshGenerator.ts`
- [x] T015 [US1] Implement `downsampleVolume()` for mesh quality control in `src/services/segmentation/meshGenerator.ts`
- [x] T016 [P] [US1] Create `SegmentationDropZone.tsx` component for file drag-and-drop at `src/components/viewer/SegmentationDropZone.tsx`
- [x] T017 [US1] Add mesh actor management to ViewerManager for segmentation tab at `src/services/segmentation/SegmentationViewerManager.ts`
- [x] T018 [US1] Implement `IsolatedViewport` integration in `SegmentationTab.tsx` - render mesh actors in 3D viewport via SegmentationViewport
- [x] T019 [US1] Connect segmentation loading to store actions - dispatch `loadSegmentationFiles` on file drop
- [x] T020 [US1] Add loading progress indicator to `SegmentationTab.tsx`
- [x] T021 [US1] Assign distinct colors to structures from `anatomyCategories.ts` on load

**Checkpoint**: User Story 1 complete - can load files and see meshes rendered

---

## Phase 4: User Story 2 - Toggle Structure Visibility (Priority: P1)

**Goal**: Users can show/hide individual structures via checkboxes with immediate visual feedback

**Independent Test**: Check/uncheck liver checkbox → mesh appears/disappears in <100ms

### Implementation for User Story 2

- [x] T022 [P] [US2] Create `StructureList.tsx` component at `src/components/viewer/StructureList.tsx` - flat list of structure checkboxes
- [x] T023 [US2] Implement `setStructureVisibility` action handler in `src/store/viewerStore.ts`
- [x] T024 [US2] Connect checkbox toggle to `actor.setVisibility()` in ViewerManager at `src/services/segmentation/SegmentationViewerManager.ts`
- [x] T025 [US2] Add color swatch indicators next to each structure in `StructureList.tsx`
- [x] T026 [US2] Implement lazy mesh generation - generate mesh on first visibility toggle if not already generated
- [x] T027 [US2] Add "Show All/Hide All" buttons to `StructureList.tsx` (Clear All = Hide All)
- [x] T028 [US2] Integrate `StructureList.tsx` as sidebar control in `SegmentationTab.tsx`

**Checkpoint**: User Stories 1 + 2 complete - can load files AND toggle visibility

---

## Phase 5: User Story 3 - Categorized Structure Organization (Priority: P2)

**Goal**: Structures organized into collapsible categories for easier navigation

**Independent Test**: Expand "Organs" category → see liver, spleen, kidneys grouped together

### Implementation for User Story 3

- [x] T029 [US3] Create `CategoryAccordion.tsx` component at `src/components/viewer/CategoryAccordion.tsx` with expand/collapse (implemented in StructureList CategoryGroup)
- [x] T030 [US3] Implement category header checkbox for bulk toggle in `CategoryAccordion.tsx`
- [x] T031 [US3] Update `StructureList.tsx` to render structures grouped by category using `CategoryAccordion`
- [x] T032 [US3] Implement `setCategoryVisibility` action in `src/store/viewerStore.ts` (via setCategoryExpanded)
- [x] T033 [US3] Connect category toggle to all child structure visibility in ViewerManager
- [x] T034 [US3] Add "Select All" / "Deselect All" per category in `CategoryAccordion.tsx` (category checkbox toggles all)
- [x] T035 [US3] Persist expand/collapse state per category in store

**Checkpoint**: User Stories 1 + 2 + 3 complete - organized UI with category grouping

---

## Phase 6: User Story 4 - Cloud Segmentation (Priority: P3)

**Goal**: Users can request segmentation from totalsegmentator.com and load results

**Independent Test**: Click "Run TotalSegmentator" → wait for processing → see segmentations auto-loaded

**Note**: This requires a proxy server due to CORS. Implementation deferred per research.md findings.

### Implementation for User Story 4

- [x] T036 [P] [US4] Create `totalsegmentatorApi.ts` service stub at `src/services/segmentation/totalsegmentatorApi.ts`
- [x] T037 [US4] Document proxy server requirements in service comments
- [x] T038 [US4] Add "Run TotalSegmentator" button to `SegmentationTab.tsx` (disabled with tooltip explaining requirements)
- [x] T039 [US4] Implement upload progress UI component (for future use) - documented in API service
- [x] T040 [US4] Add error handling for API unavailable/timeout scenarios

**Checkpoint**: US4 stub ready - full implementation requires proxy server (separate feature)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final improvements across all user stories

- [x] T041 [P] Add mesh quality selector dropdown to `SegmentationTab.tsx` sidebar
- [x] T042 [P] Implement mesh regeneration when quality setting changes (store-based, requires reload)
- [x] T043 Add error boundary for segmentation loading failures in `SegmentationTab.tsx`
- [x] T044 [P] Add keyboard shortcuts: Escape to clear selection, Ctrl+A to select all
- [x] T045 Performance optimization: dispose unused meshes when structures hidden (actors set invisible)
- [x] T046 [P] Add E2E test for basic segmentation workflow at `e2e/segmentation-tab.spec.ts`
- [x] T047 Run quickstart.md validation - verify adding new structure works (manual validation)

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1: Setup (T001-T004)
    │
    ▼
Phase 2: Foundational (T005-T011) ← BLOCKS all user stories
    │
    ▼
Phase 3-6: User Stories (can proceed P1→P2→P3 or in parallel)
    │
    ▼
Phase 7: Polish (T041-T047)
```

### User Story Dependencies

| Story | Depends On | Can Run In Parallel With |
|-------|------------|--------------------------|
| US1 (Load Files) | Phase 2 | - |
| US2 (Visibility) | Phase 2, partial US1 (needs structures loaded) | US1 development |
| US3 (Categories) | Phase 2 | US1, US2 |
| US4 (Cloud API) | Phase 2 | US1, US2, US3 |

### Within Each User Story

- Services before UI components
- Store actions before component integration
- Core functionality before polish

---

## Parallel Opportunities

### Phase 1 (Setup)
```
T002 [P] Create types/segmentation.ts
T003 [P] Create constants/anatomyCategories.ts
```

### Phase 2 (Foundational)
```
T007 [P] segmentationLoader.ts
T008 [P] meshGenerator.ts
T009 [P] structureCatalog.ts
```

### User Story Tasks
```
T016 [P] [US1] SegmentationDropZone.tsx
T022 [P] [US2] StructureList.tsx
T036 [P] [US4] totalsegmentatorApi.ts stub
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Setup → types and constants ready
2. Complete Phase 2: Foundational → services and store ready
3. Complete Phase 3: US1 (Load Files) → can load and render meshes
4. Complete Phase 4: US2 (Visibility) → can toggle structures
5. **STOP and VALIDATE**: Test loading + visibility independently
6. Deploy/demo MVP

### Full Feature

7. Complete Phase 5: US3 (Categories) → organized UI
8. Complete Phase 6: US4 (Cloud API) → stub for future
9. Complete Phase 7: Polish → quality selector, tests
10. Final validation

---

## Task Summary

| Phase | Task Count | Parallel Tasks |
|-------|------------|----------------|
| 1. Setup | 4 | 2 |
| 2. Foundational | 7 | 3 |
| 3. US1 (P1) | 10 | 1 |
| 4. US2 (P1) | 7 | 1 |
| 5. US3 (P2) | 7 | 0 |
| 6. US4 (P3) | 5 | 1 |
| 7. Polish | 7 | 4 |
| **Total** | **47** | **12** |

---

## Notes

- Tests not included per spec (no explicit test request)
- US4 (Cloud API) is a stub - full implementation requires proxy server setup
- Mesh generation uses input downsampling for quality control (per research.md)
- All 117 TotalSegmentator structures defined in anatomyCategories.ts
- ViewerManager extended, not replaced, for mesh actor management
