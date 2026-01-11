# Research: 002-ortho-slice-debug

**Goal**: Determine the optimal implementation strategy for Orthogonal Slicing (MPR) and robust debugging in a React/VTK.js application.

## 1. 2D Slice Rendering Strategy

**Decision**: Use `vtkImageReslice` with `vtkImageSlice` representation.

**Rationale**: 
- `vtkImageReslice` is the standard class in VTK for extracting 2D slices from 3D volume data.
- It allows arbitrary slicing planes over the volume data.
- `vtkImageSlice` is the 2D equivalent of `vtkVolume`, designed for rendering a single slice with high performance.
- It supports Window/Level mapping directly.

**Alternatives Considered**:
- **Volume Clipping**: Rendering the full 3D volume but setting clipping planes to show a thin slice. 
    - *Cons*: Performance is worse (still raycasting 3D), and artifacts can appear at the slice edges.
- **Canvas 2D Rendering**: Extracting pixel data to a JS Array and rendering on HTML Canvas.
    - *Cons*: Loss of GPU acceleration, expensive data transfer from WASM/VTK to JS main thread.

## 2. Viewport Management

**Decision**: Single Viewport with State-Swapping.

**Rationale**:
- Fits existing single-viewport architecture (`Viewport.tsx`).
- Simpler to implement than a 2x2 grid (Quad-View) for the first iteration.
- Maximizes screen real estate for the active slice.

## 3. Interaction Style

**Decision**: Switch `vtkInteractorStyle` based on mode.
- **3D Mode**: `vtkInteractorStyleTrackballCamera` (existing).
- **2D Mode**: `vtkInteractorStyleImage`.

**Rationale**:
- `vtkInteractorStyleImage` natively supports:
    - Left Drag: Window/Level adjustment.
    - Right Drag: Pan/Zoom (configuration needed, standard might be different but configurable).
    - Shift+Left: Pan (typical).
    - Ctrl+Left: Zoom (typical).
- We can override standard bindings to match the specification (Right Click = Pan/Zoom).

## 4. Debug Panel Implementation

**Decision**: Custom React Overlay with `console` proxying.

**Rationale**:
- We need to capture `console.error` and `console.warn` ensuring they still go to the real browser console.
- Must access `window.crossOriginIsolated` to check COOP/COEP status.
- Simple storage in React state (or Store) sufficient for "recent logs".

## 5. State Management

**Decision**: Extend `useViewerStore`.

**New State Properties**:
- `viewportMode`: 'volume' | 'axial' | 'sagittal' | 'coronal'
- `sliceIndices`: { x: number, y: number, z: number } (Current slice index for each axis)
- `windowLevel`: { width: number, level: number } (For 2D views)

## 6. Architecture Updates

- **ViewerManager**: Needs new methods:
    - `setViewportMode(mode)`
    - `setSliceIndex(axis, index)`
    - `setWindowLevel(width, level)`
- **Render Pipeline**:
    - Needs to construct 3 orthogonal logic pipelines (Reslice -> Mapper -> Actor) but only add the active one to the renderer.
    - Or reuse one pipeline and just update the Reslice axes. (Better: Keep 3 pipelines ready or one dynamic pipeline? Dynamic is lighter on memory).
    - **Refined Decision**: Use one `vtkImageReslice` pipeline and update its axes/matrices when switching views to save memory.

