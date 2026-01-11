# Tasks: Tabbed Interface Layout

**Spec**: [specs/004-feature-tabs-layout/spec.md](spec.md)
**Plan**: [specs/004-feature-tabs-layout/plan.md](plan.md)
**Context**: Refactoring application to use isolated tabs for 3D, Slice, and HU Filtering views.

## Phase 1: Setup & refactoring

Goal: Prepare the state management and rendering service for multi-instance usage.

- [x] T001 Define updated `ViewerStore` interfaces and types in `src/store/viewerStore.ts`
- [x] T002 Implement `ViewerStore` refactor splitting shared Volume from `viewStates` map in `src/store/viewerStore.ts`
- [x] T003 Refactor `ViewerManager` from singleton to Class in `src/services/render/ViewerManager.ts`
- [x] T004 Add `pauseRendering()` and `resumeRendering()` methods to `src/services/render/ViewerManager.ts`
- [x] T005 [P] Create `IViewerService` interface update in `src/types/service.ts`

## Phase 2: Foundational Infrastructure

Goal: Create the shared components needed to host the tabs.

- [x] T006 Create `ViewerContext` and Provider in `src/context/ViewerContext.tsx`
- [x] T007 Implement `IsolatedViewport` component that manages a `ViewerManager` instance in `src/components/viewer/IsolatedViewport.tsx`
- [x] T008 [P] Implement `TabBar` component in `src/components/navigation/TabBar.tsx`
- [x] T009 Create `MainLayout` component to host tabs in `src/app/layouts/MainLayout.tsx`

## Phase 3: User Story 1 - Tabbed Navigation

Goal: Users can switch between tabs, updating the active view context.

- [x] T010 [US1] Update `src/App.tsx` to use `MainLayout` instead of monolithic layout
- [x] T011 [US1] Connect `MainLayout` tab switching to `ViewerStore.activeTab` in `src/app/layouts/MainLayout.tsx`
- [x] T012 [P] [US1] Integration test: Verify tab switching updates store state in `e2e/tabs-navigation.spec.ts`

## Phase 4: User Story 2 - 3D View Tab

Goal: A dedicated 3D visualization tab with isolated camera and presets.

- [x] T013 [US2] Create `View3DTab` component using `IsolatedViewport` in `src/app/tabs/View3DTab.tsx`
- [x] T014 [US2] update `ViewportControls` to consume context-specific viewer instead of global singleton in `src/components/viewer/ViewportControls.tsx`
- [x] T015 [US2] Update `PresetSelector` to target specific tab ID in `src/components/viewer/PresetSelector.tsx`
- [x] T016 [US2] Integrate `View3DTab` into `MainLayout` in `src/app/layouts/MainLayout.tsx`

## Phase 5: User Story 3 - Slice View Tab

Goal: A dedicated Slice View tab with isolated slice navigation.

- [x] T017 [US3] Create `SliceViewTab` component using `IsolatedViewport` in `src/app/tabs/SliceViewTab.tsx`
- [x] T018 [US3] Adapt `SliceSlider` controls (if existing) or refactor slice controls to use tab ID in `src/components/viewer/ViewportControls.tsx`
- [x] T019 [US3] Integrate `SliceViewTab` into `MainLayout` in `src/app/layouts/MainLayout.tsx`
- [x] T020 [US3] Verify slice index independence between tabs (manual check or unit test)

## Phase 6: User Story 4 - HU Filtering Tab

Goal: A dedicated tab for density filtering with isolated visual state.

- [x] T021 [US4] Create `HUFilteringTab` component using `IsolatedViewport` in `src/app/tabs/HUFilteringTab.tsx`
- [x] T022 [US4] Update `SegmentationControl` to apply filters only to active viewer context in `src/components/viewer/SegmentationControl.tsx`
- [x] T023 [US4] Integrate `HUFilteringTab` into `MainLayout` in `src/app/layouts/MainLayout.tsx`

## Phase 7: Polish & Performance

Goal: Optimize multiple renderers and clean up interactions.

- [x] T024 Implement "Pause on Inactive" logic in `IsolatedViewport` using `ViewerManager.pauseRendering` in `src/components/viewer/IsolatedViewport.tsx`
- [x] T025 [P] Add global `window.viewerRegistry` for debugging as defined in Research in `src/services/render/ViewerRegistry.ts`
- [x] T026 Final styling polish for Tab bar and content area in `src/app/layouts/MainLayout.tsx`

## Dependencies

- Phase 1 & 2 must be complete before any User Story phase.
- User Story phases (3, 4, 5, 6) can be implemented in parallel if strictly adhering to the `IsolatedViewport` contract, but sequential is safer for the Store refactor.
