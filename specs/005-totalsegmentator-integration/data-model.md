# Data Model: TotalSegmentator Integration

**Feature**: 005-totalsegmentator-integration  
**Date**: 2026-01-07

## Entity Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            SegmentationStore                                │
│  (Zustand slice - extends viewerStore)                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  structures: Map<string, Structure>                                         │
│  categories: Category[]                                                     │
│  loadedFiles: string[]                                                      │
│  meshQuality: MeshQuality                                                   │
│  isProcessing: boolean                                                      │
└────────────────────────────┬────────────────────────────────────────────────┘
                             │ contains
                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Structure                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│  id: string              # Unique identifier (e.g., "liver", "kidney_left") │
│  name: string            # Display name (e.g., "Liver", "Left Kidney")      │
│  categoryId: string      # Reference to parent category                     │
│  color: [r, g, b]        # RGB color (0-1 range)                            │
│  visible: boolean        # Current visibility state                         │
│  loaded: boolean         # Whether NIfTI data has been loaded               │
│  mesh?: MeshData         # Generated mesh (lazy, nullable)                  │
│  vtkImageData?: any      # Raw VTK image data (nullable)                    │
└────────────────────────────┬────────────────────────────────────────────────┘
                             │ has (lazy)
                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              MeshData                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│  actor: vtkActor         # VTK actor for rendering                          │
│  mapper: vtkMapper       # VTK mapper                                       │
│  polyData: vtkPolyData   # Generated surface mesh                           │
│  polygonCount: number    # Number of polygons in mesh                       │
│  quality: MeshQuality    # Quality setting used for generation              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              Category                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│  id: string              # Unique identifier (e.g., "organs", "skeletal")   │
│  name: string            # Display name (e.g., "Organs", "Skeletal System") │
│  expanded: boolean       # UI state - is category expanded                  │
│  structureIds: string[]  # IDs of structures in this category               │
│  baseColor: [h, s, l]    # HSL base color for category                      │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Type Definitions

```typescript
// src/types/segmentation.ts

export type MeshQuality = 'low' | 'medium' | 'high';

export interface MeshQualityConfig {
  label: string;
  downsampleFactor: number;
  targetPolygons: number;
}

export const MESH_QUALITY_SETTINGS: Record<MeshQuality, MeshQualityConfig> = {
  low: { label: 'Low (~10k polygons)', downsampleFactor: 4, targetPolygons: 10000 },
  medium: { label: 'Medium (~50k polygons)', downsampleFactor: 2, targetPolygons: 50000 },
  high: { label: 'High (~200k polygons)', downsampleFactor: 1, targetPolygons: 200000 },
};

export interface Structure {
  id: string;
  name: string;
  categoryId: string;
  color: [number, number, number];
  visible: boolean;
  loaded: boolean;
  mesh?: MeshData;
  vtkImageData?: any; // vtkImageData (non-serializable)
}

export interface MeshData {
  actor: any;       // vtkActor (non-serializable)
  mapper: any;      // vtkMapper (non-serializable)
  polyData: any;    // vtkPolyData (non-serializable)
  polygonCount: number;
  quality: MeshQuality;
}

export interface Category {
  id: string;
  name: string;
  expanded: boolean;
  structureIds: string[];
  baseColor: [number, number, number]; // HSL
}

export interface SegmentationState {
  structures: Map<string, Structure>;
  categories: Category[];
  loadedFiles: string[];
  meshQuality: MeshQuality;
  isProcessing: boolean;
}
```

## Store Extensions

```typescript
// Extend viewerStore.ts

export type TabId = 'view-3d' | 'view-slice' | 'view-hu' | 'view-segmentation';

// Add to ViewerState interface
interface ViewerState {
  // ... existing state ...
  
  // Segmentation state
  segmentation: SegmentationState;
  
  // Segmentation actions
  loadSegmentationFiles: (files: File[]) => Promise<void>;
  setStructureVisibility: (structureId: string, visible: boolean) => void;
  setCategoryVisibility: (categoryId: string, visible: boolean) => void;
  setMeshQuality: (quality: MeshQuality) => void;
  generateMesh: (structureId: string) => Promise<void>;
  clearSegmentations: () => void;
}
```

## State Transitions

### Loading Flow

```
IDLE
  │
  ▼ loadSegmentationFiles(files)
LOADING
  │
  ├── For each file:
  │   │
  │   ▼ Parse NIfTI
  │   PARSED
  │   │
  │   ▼ Create Structure entry
  │   REGISTERED
  │
  ▼ All files processed
READY
```

### Visibility Toggle Flow

```
Structure.visible = false
  │
  ▼ setStructureVisibility(id, true)
  │
  ├── If mesh exists:
  │   │
  │   ▼ actor.setVisibility(true)
  │   VISIBLE
  │
  └── If mesh not generated:
      │
      ▼ generateMesh(id)
      GENERATING
      │
      ▼ Create marching cubes mesh
      VISIBLE
```

## Validation Rules

| Field | Rule | Error |
|-------|------|-------|
| `Structure.id` | Must be unique within store | `DUPLICATE_STRUCTURE_ID` |
| `Structure.color` | Each RGB value 0-1 | `INVALID_COLOR_RANGE` |
| `Category.structureIds` | All IDs must exist in `structures` map | `INVALID_STRUCTURE_REFERENCE` |
| `MeshQuality` | Must be 'low', 'medium', or 'high' | `INVALID_MESH_QUALITY` |
| NIfTI file | Must have `.nii.gz` extension | `INVALID_FILE_FORMAT` |
| NIfTI dimensions | Should match CT volume (warning only) | `DIMENSION_MISMATCH_WARNING` |

## Relationships

```
Category ──1:N──► Structure
Structure ──1:1──► MeshData (optional, lazy)
Structure ──1:1──► vtkImageData (optional, lazy)
```

## Persistence

**None** - All segmentation state is session-only. Users must re-load segmentation files on page refresh. This matches the existing CT volume loading behavior.

## Default State

```typescript
const DEFAULT_SEGMENTATION_STATE: SegmentationState = {
  structures: new Map(),
  categories: [
    { id: 'organs', name: 'Organs', expanded: true, structureIds: [], baseColor: [0, 70, 50] },
    { id: 'skeletal', name: 'Skeletal System', expanded: false, structureIds: [], baseColor: [30, 70, 50] },
    { id: 'cardiovascular', name: 'Cardiovascular', expanded: false, structureIds: [], baseColor: [0, 80, 40] },
    { id: 'muscles', name: 'Muscles', expanded: false, structureIds: [], baseColor: [350, 60, 50] },
    { id: 'other', name: 'Other', expanded: false, structureIds: [], baseColor: [200, 50, 50] },
  ],
  loadedFiles: [],
  meshQuality: 'medium',
  isProcessing: false,
};
```
