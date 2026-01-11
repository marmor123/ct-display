# Data Model

## Entities

### `VolumeMetadata`
Properties describing the physical space of the loaded scan.
- `dimensions`: `[number, number, number]` (x, y, z size in voxels)
- `spacing`: `[number, number, number]` (mm per voxel)
- `origin`: `[number, number, number]` (physical world origin)
- `range`: `[number, number]` (min/max intensity values, e.g., -1000 to 3000 HU)

### `TransferFunctionPreset`
A definition for converting Hounsfield Units to visual opacity/color.
- `id`: `string` (e.g., "bone", "soft_tissue")
- `name`: `string` (Display name)
- `controlPoints`: `Array<{ x: number, r: number, g: number, b: number, a: number }>`
    - `x`: Hounsfield Unit value
    - `r, g, b`: Color components (0-1)
    - `a`: Opacity (0-1)

### `AnatomicalStructure`
Represents a segment found in the segmentation mask.
- `id`: `number` (The integer value in the label map)
- `name`: `string` (e.g., "Left Rib 5")
- `category`: `string` (e.g., "Skeletal")
- `color`: `[number, number, number]` (RGB display color for the 3D surface)

## State Store (Zustand)

```typescript
interface ViewerState {
  // Data
  primaryVolume: VolumeMetadata | null;
  segmentationLoaded: boolean;
  
  // Visibility State
  // Map of Segmentation Label ID -> Visible boolean
  anatomyVisibility: Record<number, boolean>;
  
  // Rendering State
  activePresetId: string;
  isLoading: boolean;
  loadProgress: number; // 0-100
  
  // Actions
  loadPrimaryVolume: (files: File[]) => Promise<void>;
  loadSegmentation: (file: File) => Promise<void>;
  setStructureVisibility: (id: number, visible: boolean) => void;
  setCategoryVisibility: (category: string, visible: boolean) => void;
  applyPreset: (presetId: string) => void;
}
```
