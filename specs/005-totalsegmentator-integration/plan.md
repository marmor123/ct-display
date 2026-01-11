# Implementation Plan: TotalSegmentator Integration

**Branch**: `005-totalsegmentator-integration` | **Date**: 2026-01-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/005-totalsegmentator-integration/spec.md`

## Summary

Add a 4th "Segmentation" tab to the CT Display application that visualizes TotalSegmentator anatomical structure segmentations as 3D surface meshes. Users can load local NIfTI segmentation files via drag-and-drop or fetch from totalsegmentator.com (programmatic web requests). Structures are organized by anatomical category with toggleable visibility and configurable mesh quality.

## Technical Context

**Language/Version**: TypeScript 5.9, React 19  
**Primary Dependencies**: VTK.js (3D rendering, marching cubes), itk-wasm (NIfTI parsing), Zustand (state)  
**Storage**: N/A (files loaded on-demand, no persistence)  
**Testing**: Playwright (E2E), Vitest (unit)  
**Target Platform**: Web browser (Chrome, Firefox, Safari)  
**Project Type**: Single-page web application  
**Performance Goals**: 60 fps rendering, <2s mesh generation per structure, <10s for 100+ files  
**Constraints**: <100ms visibility toggle response, handle 117 structure classes  
**Scale/Scope**: Single-user desktop application, 4 tabs, ~50 components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. High-Performance Rendering | ✅ PASS | VTK.js marching cubes for mesh generation; visibility toggle via actor visibility (no re-render); configurable polygon count |
| II. Modular Architecture | ✅ PASS | New tab follows existing tab pattern; segmentation service isolated from rendering; plugin-ready structure categorization |
| III. Strict Type Safety | ✅ PASS | All entities typed (Structure, Category, Mesh); Zustand store extensions typed; no `any` unless ITK/VTK interfaces require |
| IV. Professional Medical UI | ✅ PASS | Hierarchical category organization; color-coded structures; consistent with existing tab design |
| V. Performance & Concurrency | ✅ PASS | NIfTI parsing via itk-wasm Web Workers; mesh generation can use workers; lazy loading of structures |

## Project Structure

### Documentation (this feature)

```text
specs/005-totalsegmentator-integration/
├── plan.md              # This file
├── research.md          # Phase 0: VTK marching cubes, web scraping approach
├── data-model.md        # Phase 1: Structure, Category, Mesh entities
├── quickstart.md        # Phase 1: How to add new structures/categories
├── contracts/           # Phase 1: Segmentation service interfaces
│   └── segmentation-service.ts
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── tabs/
│       └── SegmentationTab.tsx     # NEW: 4th tab component
├── components/
│   └── viewer/
│       ├── StructureList.tsx       # NEW: Categorized checkbox list
│       └── SegmentationControl.tsx # EXISTING: Will be replaced/extended
├── services/
│   ├── segmentation/
│   │   ├── segmentationLoader.ts   # NEW: Load multiple NIfTI files
│   │   ├── meshGenerator.ts        # NEW: Marching cubes wrapper
│   │   ├── structureCatalog.ts     # NEW: 117 structure definitions + categories
│   │   └── totalsegmentatorApi.ts  # NEW: Web requests to totalsegmentator.com
│   └── render/
│       └── ViewerManager.ts        # UPDATE: Add mesh actor management
├── store/
│   └── viewerStore.ts              # UPDATE: Add segmentation state (TabId, structures)
├── types/
│   └── segmentation.ts             # NEW: Structure, Category, MeshQuality types
└── constants/
    └── anatomyCategories.ts        # NEW: Category definitions & colors

e2e/
└── segmentation-tab.spec.ts        # NEW: E2E tests for the tab
```

**Structure Decision**: Follows existing single-project structure. New tab in `src/app/tabs/`, services in `src/services/segmentation/`, types in `src/types/`. Extends existing patterns from tabs 1-3.

## Complexity Tracking

> No constitution violations. Feature follows established patterns.

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| 4th Tab | Add new tab | User explicitly requested separate tab; HU Filtering serves different purpose |
| Web Scraping | P3 Priority | No formal API exists; programmatic requests to website; acceptable for research prototype |
| Worker Offload | Mesh generation | Heavy marching cubes computation must not block UI per Principle V |
