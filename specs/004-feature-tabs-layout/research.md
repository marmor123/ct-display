# Research: Tabbed Architecture & VTK Isolation

## Research Goals

1. Determine the most memory-efficient way to implement "Separate Renderers" (FR-011) using VTK.js in React.
2. Define the State Management pattern for "Shared Volume / Isolated View".
3. Define the Refactoring strategy for `ViewerManager`.

## 1. VTK.js Rendering Architecture

### Strategy: Multiple `vtkGenericRenderWindow` vs Single Window/Multiple Viewports

**Context**: FR-011 requires "separate VTK Renderer... for each tab".

**Options**:
A. **Unmount on Tab Switch**: Destroy the `vtkGenericRenderWindow` and `ViewerManager` when the tab is hidden. Re-create on show.
   - *Pros*: Low memory (only 1 active context). Strict isolation.
   - *Cons*: Slow switching (>200ms SC-003 might fail). Relies on fast volume re-mapper generation.

B. **Keep Mounted / display:none**: Keep all tabs mounted but hidden.
   - *Pros*: Instant switching. State perfectly preserved.
   - *Cons*: Heavy VRAM usage (3+ WebGL contexts). Browsers have a limit on WebGL contexts (usually 8-16, so 3 is fine).
   - *Risk*: Multiple animation loops running? Need to pause rendering loop when hidden.

**Decision**: **Option B (Keep Mounted)** with **Pause Logic**.
- **Rationale**: User prioritized "easier debugging" and separate state. Browsers can handle 3 contexts. "Unmount" risks losing complex state or feeling sluggish.
- **Requirement**: We must implement a `.stopRendering()` or `.pause()` method on `ViewerManager` to stop the requestAnimationFrame loop when the tab is inactive to save CPU/GPU.

## 2. ViewerManager Refactor

**Current**: Singleton object exported from module.
**Future**: Class that can be instantiated.

**Pattern**: React Context (`ViewerContext`)
Each `Tab` or `IsolatedViewport` will wrap its children in a `ViewerProvider` that instantiates a *new* `ViewerManager`.

```tsx
// Component Structure
<Tabs>
  <Tab value="3d">
     <ViewerProvider id="view-3d" mode="3d">
        <View3DTabContent />
     </ViewerProvider>
  </Tab>
  <Tab value="slice">
     <ViewerProvider id="view-slice" mode="slice">
        <SliceViewTabContent />
     </ViewerProvider>
  </Tab>
</Tabs>
```

**Global Access**:
The `useViewerStore` still holds the *Global Data* (Volume).
The `ViewerManager` instances will subscribe to the store but filtering for their specific needs, OR the components pass data to the Manager.
*Refinement*: To support "debug console" accessing specific viewers, we can store references to them in a registry: `window.viewerRegistry = { '3d': vm1, 'slice': vm2 }`.

## 3. State Management (Zustand)

Current Store:
- `viewportMode` (Global) -> **Needs to be isolated or driven by Tab**
- `primaryVolume` (Global) -> **Remains Global** (FR-006)
- `sliceIndices` (Global) -> **Needs to be Per-Tab?**
   - FR-010 says "Slice Isolation... Each tab tracks its own Current Slice".
   - So `sliceIndices` in global store moves to `tabStates: Record<TabId, TabState>`.

**New Store Shape**:
```typescript
interface ViewerStore {
  // Global Data
  primaryVolume: VolumeMetadata;
  activeTab: '3d' | 'slice' | 'hu';
  
  // Tab-Specific State Containers
  tabStates: {
     '3d': { camera: ..., slice: ... },
     'slice': { camera: ..., slice: ... },
     'hu': { camera: ..., slice: ... }
  }
}
```
*Alternative*: Keep React Component State for ephemeral things like Camera/Slice?
*Decision*: Keep in Store (Zustand) to allow easy saving/restoring and debugging via Redux DevTools, which fits the "easier debugging" goal.

## 4. Implementation Steps

1. **Refactor Store**: Split state into `common` (volume) and `isolated` (view params).
2. **Refactor Manager**: Convert `ViewerManager` to `class ViewerManager`. Add `mount(container)`, `unmount()`, `pause()`, `resume()`.
3. **Create Context**: `ViewerContext` to hold the manager instance.
4. **Layout**: Implement Top-level Tabs.
