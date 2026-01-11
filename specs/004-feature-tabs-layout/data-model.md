# Data Model: Viewer Store Refactor

## Global State (Zustand)

The store will be partitioned into **Shared Data** (Volume) and **Isolated View States** (Tab-specific).

### Types

```typescript
type TabId = 'view-3d' | 'view-slice' | 'view-hu';

interface TabViewState {
  // Navigation
  viewportMode: '3d' | 'axial' | 'sagittal' | 'coronal';
  
  // Slice Navigation (FR-010)
  sliceIndices: { x: number; y: number; z: number };
  
  // Rendering Parameters
  windowLevel: { width: number; level: number };
  activePresetId: string;
  
  // Visibility (FR-004)
  anatomyVisibility: Record<number, boolean>;
}

interface VolumeMetadata {
  dimensions: [number, number, number];
  spacing: [number, number, number];
  origin: [number, number, number];
  range: [number, number];
}
```

### Store Interface

```typescript
interface ViewerStore {
  // --- SHARED DATA (FR-006) ---
  primaryVolume: VolumeMetadata | null;
  isLoading: boolean;
  loadProgress: number;
  
  // Actions
  setPrimaryVolume: (meta: VolumeMetadata) => void;
  setLoading: (loading: boolean, progress?: number) => void;

  // --- UI STATE ---
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;

  // --- ISOLATED VIEW STATES (FR-008, FR-009, FR-010) ---
  // Using a map allows us to easily add new tabs (FR-007)
  viewStates: Record<TabId, TabViewState>;
  
  // Actions for specific views
  setTabViewportMode: (tabId: TabId, mode: ViewportMode) => void;
  setTabSliceIndex: (tabId: TabId, axis: 'x' | 'y' | 'z', index: number) => void;
  setTabWindowLevel: (tabId: TabId, width: number, level: number) => void;
  setTabPreset: (tabId: TabId, presetId: string) => void;
  
  // Initialize default state for a tab
  initTabState: (tabId: TabId) => void;
}
```

## ViewerManager Class

The `ViewerManager` will no longer be a global singleton. It will be a class instantiated by a React Context Provider.

```typescript
class ViewerManager {
  public id: string;
  private container: HTMLElement;
  private renderer: vtkRenderer;
  private renderWindow: vtkGenericRenderWindow;
  
  constructor(id: string) {
    this.id = id;
  }
  
  public initialize(container: HTMLElement) { ... }
  public destroy() { ... }
  
  // Lifecycle for Tab Switching (Performance)
  public pauseRendering() { 
      // Stop animation loop
  }
  public resumeRendering() {
      // Restart animation loop if needed
      // Force one render to Ensure consistency
  }
  
  public loadVolume(volumeData: any) { ... }
}
```
