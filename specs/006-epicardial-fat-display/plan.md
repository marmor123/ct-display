# Implementation Plan: Epicardial Fat Display

**Branch**: `006-epicardial-fat-display` | **Date**: January 9, 2026 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/006-epicardial-fat-display/spec.md`

## Summary

Display epicardial fat alongside heart chamber segmentations from TotalSegmentator heartchambers_highres output. The feature adds a new "Cardiac Fat Analysis" tab (5th tab) that renders heart chamber meshes with HU-thresholded fat tissue (-190 to -30 HU). Users can constrain fat display to the pericardial region using a union of heart segmentation masks plus configurable margin dilation.

## Technical Context

**Language/Version**: TypeScript 5.9+ (strict mode)
**Primary Dependencies**: VTK.js (v34.16+), React 19, Zustand 5, itk-wasm (v1.0+)
**Storage**: In-memory (Zustand store), NIfTI export via itk-wasm
**Testing**: Vitest (unit), Playwright (E2E)
**Target Platform**: Web browser (modern Chrome, Firefox, Edge with WebGL 2.0)
**Project Type**: Single React+Vite web application
**Performance Goals**: <5s combined visualization load, <500ms HU threshold updates, 60fps rendering
**Constraints**: Adaptive GPU memory usage, graceful degradation on low-end hardware
**Scale/Scope**: Single CT volume + 7 heart chamber segmentations + fat volume overlay

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. High-Performance Rendering | ✅ PASS | VTK.js GPU volume rendering for fat; segmentation meshes via existing marching cubes pipeline |
| II. Modular Architecture | ✅ PASS | New tab isolated via IsolatedViewport pattern; CardiacFatManager as dedicated service |
| III. Strict Type Safety | ✅ PASS | All new interfaces/types defined; existing TypeScript strict mode maintained |
| IV. Professional Medical UI | ✅ PASS | Clinical fat coloring (yellow-orange); clean controls; boundary visualization |
| V. Performance & Concurrency | ✅ PASS | Dilation computed in Web Worker; fat thresholding via GPU shader uniforms |

## Project Structure

### Documentation (this feature)

```text
specs/006-epicardial-fat-display/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── cardiac-fat-service.ts
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
src/
├── app/
│   └── tabs/
│       └── CardiacFatTab.tsx           # New 5th tab component
├── components/
│   └── viewer/
│       └── controls/
│           └── CardiacFatControls.tsx  # HU threshold sliders, constraint toggles
├── services/
│   ├── cardiacFat/                     # NEW: Fat analysis service
│   │   ├── index.ts                    # Service exports
│   │   ├── CardiacFatManager.ts        # VTK rendering for combined view
│   │   ├── heartRegionConstraint.ts    # Union mask generation + dilation
│   │   ├── fatThreshold.ts             # HU filtering logic
│   │   └── fatExporter.ts              # NIfTI export functionality
│   └── segmentation/                   # EXTEND: Add heart chamber loading
│       └── heartChamberLoader.ts       # Heart-specific structure detection
├── store/
│   └── viewerStore.ts                  # EXTEND: Add cardiac fat state slice
├── types/
│   └── cardiacFat.ts                   # NEW: Type definitions
├── constants/
│   └── anatomyCategories.ts            # EXTEND: Add heartchambers_highres structures
└── workers/
    └── dilationWorker.ts               # NEW: Morphological dilation in Web Worker

e2e/
└── cardiac-fat.spec.ts                 # E2E tests for new tab
```

**Structure Decision**: Follows existing single-project pattern. New `cardiacFat/` service parallels `segmentation/` service. Web Worker for CPU-intensive dilation operation maintains UI responsiveness per Constitution Principle V.

## Complexity Tracking

> No constitution violations requiring justification.

