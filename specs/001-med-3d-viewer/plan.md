# Implementation Plan: Medical 3D Viewer

**Branch**: `001-med-3d-viewer` | **Date**: 2026-01-05 | **Spec**: [specs/001-med-3d-viewer/spec.md](spec.md)
**Input**: Feature specification from `specs/001-med-3d-viewer/spec.md`

## Summary

Build a high-performance web-based 3D medical imaging workstation using React, TypeScript, and VTK.js. Key features include Volume Rendering from DICOM/NIfTI inputs, Transfer Function presets (Bone, Soft Tissue), and Segmentation Overlays (TotalSegmentator). The architecture leverages Web Workers (itk-wasm) for off-main-thread parsing and Zustand for high-frequency state management without UI jank.

## Technical Context

**Language/Version**: TypeScript 5.x (Strict Mode)
**Primary Dependencies**: React 18/19, @kitware/vtk.js, itk-wasm, Zustand, Tailwind CSS, ShadcnUI, Vite
**Storage**: In-memory (primary), potentially IndexedDB (for large volume caching - optional)
**Testing**: Vitest (Unit), React Testing Library (Component), Playwright (E2E)
**Target Platform**: Modern Web Browsers (WebGL 2.0/WebGPU capable)
**Project Type**: Single Page Application (SPA)
**Performance Goals**: 60 FPS during rotation/zoom; <100ms interaction latency for UI toggles.
**Constraints**: Fully client-side processing (privacy), Strict separation of View/Logic.
**Scale/Scope**: MVP Viewer with extensible plugin architecture.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Implementation Plan |
|:---|:---:|:---|
| **High-Performance Rendering** |  | Using **@kitware/vtk.js** with hardware acceleration. |
| **Modular Architecture** |  | Decoupling rendering engine from React via Custom Hooks/Service layer. |
| **Strict Type Safety** |  | **TypeScript** enforced. No `any` allowed in core logic. |
| **Professional Medical UI** |  | **ShadcnUI** + **Tailwind** for clean, reliable high-density interfaces. |
| **Performance & Concurrency** |  | **itk-wasm** running in **Web Workers** for ensuring main thread responsiveness. |

## Project Structure

### Documentation (this feature)

```text
specs/001-med-3d-viewer/
 plan.md              # This file
 research.md          # Technology decisions and configuration patterns
 data-model.md        # State definitions and Anatomy/Transfer Function schemas
 quickstart.md        # Setup guide for developers
 contracts/           # Interfaces for Viewer, Plugins, and Worker messages
```

### Source Code (repository root)

```text
src/
 components/          # React UI Components (Sidebar, Toolbar, Viewport)
    ui/              # ShadcnUI primitives
    viewer/          # Feature-specific components
 services/            # Core Application Logic
    render/          # VTK.js wrappers and rendering engine
    worker/          # Web Worker entry points (itk-wasm)
    segmentation/    # Anatomy labeling logic
 store/               # Zustand stores (useViewerStore, usePreferenceStore)
 types/               # Shared TypeScript interfaces
 utils/               # Helper functions
 App.tsx              # Root component
```

**Structure Decision**: standard Vite + React SPA structure, with a distinct `services/render` folder to isolate VTK.js logic as required by the modular architecture principle.

## Complexity Tracking

N/A - Compliant with constitution.
