# ct-display Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-01-05

## Active Technologies
- In-memory (primary), potentially IndexedDB (for large volume caching - optional) (001-med-3d-viewer)
- [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION] + [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION] (002-ortho-slice-debug)
- [if applicable, e.g., PostgreSQL, CoreData, files or N/A] (002-ortho-slice-debug)
- TypeScript 5.x + Playwright (@playwright/test), Vite (server integration) (003-add-playwright-tests)
- N/A (Test artifacts only) (003-add-playwright-tests)
- TypeScript 5+ (React 18, Vite 5) + @kitware/vtk.js (Rendering), tailwindcss (UI), zustand (State) (004-feature-tabs-layout)
- N/A (In-memory state) (004-feature-tabs-layout)
- TypeScript 5.9, React 19 + VTK.js (3D rendering, marching cubes), itk-wasm (NIfTI parsing), Zustand (state) (005-totalsegmentator-integration)
- N/A (files loaded on-demand, no persistence) (005-totalsegmentator-integration)
- TypeScript 5.9+ (strict mode) + VTK.js (v34.16+), React 19, Zustand 5, itk-wasm (v1.0+) (006-epicardial-fat-display)
- In-memory (Zustand store), NIfTI export via itk-wasm (006-epicardial-fat-display)

- TypeScript 5.x (Strict Mode) + React 18/19, @kitware/vtk.js, itk-wasm, Zustand, Tailwind CSS, ShadcnUI, Vite (001-med-3d-viewer)

## Project Structure

```text
src/
tests/
```

## Commands

npm test; npm run lint

## Code Style

TypeScript 5.x (Strict Mode): Follow standard conventions

## Recent Changes
- 006-epicardial-fat-display: Added TypeScript 5.9+ (strict mode) + VTK.js (v34.16+), React 19, Zustand 5, itk-wasm (v1.0+)
- 005-totalsegmentator-integration: Added TypeScript 5.9, React 19 + VTK.js (3D rendering, marching cubes), itk-wasm (NIfTI parsing), Zustand (state)
- 004-feature-tabs-layout: Added TypeScript 5+ (React 18, Vite 5) + @kitware/vtk.js (Rendering), tailwindcss (UI), zustand (State)


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
