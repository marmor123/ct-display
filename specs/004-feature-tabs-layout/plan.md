# Implementation Plan: Tabbed Interface Layout

**Branch**: `004-feature-tabs-layout` | **Date**: 2025-02-24 | **Spec**: [specs/004-feature-tabs-layout/spec.md](spec.md)
**Input**: Feature specification from `/specs/004-feature-tabs-layout/spec.md`

## Summary

Refactor the application from a monolithic single-viewport interface to a tabbed layout containing three distinct workspaces: **3D View**, **Slice View**, and **HU Filtering**. Each tab will be fully isolated with its own VTK renderer, camera state, and interaction controls to facilitate easier debugging and clear separation of concerns.

## Technical Context

**Language/Version**: TypeScript 5+ (React 18, Vite 5)
**Primary Dependencies**: @kitware/vtk.js (Rendering), tailwindcss (UI), zustand (State)
**Storage**: N/A (In-memory state)
**Testing**: Playwright (E2E)
**Target Platform**: Web (Modern Browsers, WebGL2/WebGPU capable)
**Project Type**: Single Page Application (SPA)
**Performance Goals**: >30fps interaction per tab. Sub-200ms tab switching.
**Constraints**: High memory usage expected due to multiple VTK renderers; resource management is critical.
**Scale/Scope**: 3 core tabs invially. Extensible for future modules.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. High-Performance Rendering**: Uses VTK.js. Multiple renderers increase VRAM usage but strictly enforce isolation as requested.
- **II. Modular Architecture**: Tab system explicitly supports adding new features (Future "Segmentation" tab) without touching existing ones.
- **III. Strict Type Safety**: Full TypeScript definitions for new Store slices and Props.
- **IV. Professional Medical UI**: Clean tab navigation using Radix UI or simple Tailwind components.
- **V. Performance & Concurrency**: Inactive tabs must not consume render cycles.

## Project Structure

### Documentation (this feature)

```text
specs/004-feature-tabs-layout/
 plan.md              # This file
 research.md          # Visual rendering isolation strategy
 data-model.md        # Updated ViewerStore structure
 contracts/           # N/A (Client-side only)
 tasks.md             # Implementation steps
```

### Source Code

```text
src/
 app/
    layouts/
       MainLayout.tsx       # New: Tab container
    tabs/
        View3DTab.tsx        # New: 3D specific layout
        SliceViewTab.tsx     # New: 2D specific layout
        HUFilteringTab.tsx   # New: Filtering layout
 components/
    navigation/
       TabBar.tsx
    viewer/
        IsolatedViewport.tsx # New: Wrapper for isolated ViewerManager instances
 services/
    render/
        ViewerManager.ts     # Refactor: From Singleton to Class
 store/
    viewerStore.ts           # Update: Slices for each tab
 App.tsx                      # Update: Use MainLayout
```

**Structure Decision**: Moving towards a feature-based folder structure for tabs while keeping shared components in `components/`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Multiple VTK Renderers | User explicitly requested "Total Separation" for debugging/isolation (FR-011) | Sharing a single renderer led to state leaks (ghosting artifacts) in previous debugging sessions. |
