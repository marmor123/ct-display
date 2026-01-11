# Research & Technical Decisions

## 1. VTK.js Integration with React

**Context**: VTK.js is an imperative, stateful library, while React is declarative. Direct coupling leads to issues.

**Decision**:
- Use a **Ref-based pattern**. The React component provides a `<div>` ref.
- A `ViewerManager` class (in `services/render/`) takes this ref and initializes `vtkGenericRenderWindow`.
- React `useEffect` handles lifecycle:
    - **Mount**: `viewerManager.initialize(containerRef.current)`
    - **Unmount**: `viewerManager.destroy()` (cleans up WebGL contexts, event listeners).
- **Rationale**: Isolates VTK complexity. React only cares about the container and passing high-level state (e.g., "load this file").

## 2. DICOM/NIfTI Parsing with itk-wasm

**Context**: Parsing large medical images blocks the main thread. WASM is required for speed. `itk-wasm` relies on static assets (.wasm files) being served correctly.

**Decision**:
- Use `itk-wasm` for reading files.
- **Vite Configuration**:
    - Use `vite-plugin-static-copy` to copy `itk-wasm` build artifacts (WASM binaries, worker scripts) from `node_modules` to `dist/itk/`.
    - Configure `itk-wasm` pipeline paths to point to this public directory.
- **Worker Strategy**: `readImageFile` runs in a web worker by default in `itk-wasm`. We just need to await the promise.
- **Alternatives Considered**: `ami.js` (outdated), `cornerstone` (complex dependency chain for just a viewer). `itk-wasm` is the most modular/focused choice.

## 3. TotalSegmentator Label Mapping

**Context**: TotalSegmentator outputs a NIfTI mask where integers (1, 2, 3...) correspond to organs.

**Decision**:
- **Dataset**: We will use the standard v1/v2 label map from TotalSegmentator repo.
- **Implementation**: Hardcode `TotalSegmentatorLabels.ts` constant with `Record<number, { name: string, category: string }>`.
- **Categories**: Map individual IDs to groups:
    - **Cardiovascular**: Heart, Aorta, Vena Cava...
    - **Skeletal**: Ribs, Vertebrae, Skull...
    - **Organs**: Liver, Spleen, Kidneys...

## 4. State Management (Zustand)

**Decision**:
- `useViewerStore`:
    - `volumes`: Map of loaded volumes.
    - `camera`: Position, Zoom (synced loosely or on end-interaction).
    - `transferFunction`: Current preset ID and point data.
    - `segmentationVisibility`: `Record<number, boolean>` (label ID -> visible).
- **Optimization**: VTK camera updates happen every frame. usage of `subscribe` or transient updates might be needed to avoid React re-render thrashing if we display live camera coords. For this MVP, we likely don't need live coords in UI, so syncing on `interactionEnd` is sufficient.

## 5. UI Components (Shadcn/Tailwind)

**Decision**:
- **Sidebar**: `ResizablePanel` from Shadcn.
- **Presets**: `ToggleGroup` or `Select`.
- **Visibility**: `ScrollArea` containing mapped `Checkbox` items.
- **Search**: standard `Input` with client-side filtering of the label list.
