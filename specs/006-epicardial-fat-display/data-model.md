# Data Model: Epicardial Fat Display

**Feature**: 006-epicardial-fat-display  
**Date**: January 9, 2026

## Entities

### CardiacFatState (Store Slice)

State managed in Zustand store for the Cardiac Fat Analysis tab.

```typescript
interface CardiacFatState {
  // Fat Detection Settings
  huThreshold: HUThresholdRange;
  
  // Heart Region Constraint
  heartRegionConstraint: HeartRegionConstraint;
  
  // Display Settings
  displayMode: FatDisplayMode;
  fatOpacity: number;               // 0.0 - 1.0
  fatColor: [number, number, number]; // RGB 0-1
  showExcludedFat: boolean;         // Show gray fat outside constraint
  showBoundaryOutline: boolean;     // Show wireframe around heart region
  
  // Computed Data (non-serializable references)
  constraintMask: unknown | null;   // Dilated union mask (vtkImageData)
  fatVolume: unknown | null;        // Masked fat volume (vtkImageData)
  
  // Processing State
  isComputingMask: boolean;
  maskComputeProgress: number;      // 0-100
  
  // Loaded Heart Structures
  heartStructures: Map<string, HeartChamberStructure>;
  heartStructureWarnings: string[]; // Missing structures
}
```

### HUThresholdRange

User-configurable HU bounds for fat detection.

```typescript
interface HUThresholdRange {
  lower: number;     // Default: -190 HU
  upper: number;     // Default: -30 HU
  isValid: boolean;  // lower < upper
}

const DEFAULT_FAT_HU_RANGE: HUThresholdRange = {
  lower: -190,
  upper: -30,
  isValid: true
};
```

### HeartRegionConstraint

Configuration for spatial constraint around heart.

```typescript
interface HeartRegionConstraint {
  enabled: boolean;
  marginMm: number;           // Default: 15mm dilation
  computedMarginVoxels: [number, number, number] | null; // Converted from mm using spacing
}

const DEFAULT_HEART_CONSTRAINT: HeartRegionConstraint = {
  enabled: true,
  marginMm: 15,
  computedMarginVoxels: null
};
```

### FatDisplayMode

Rendering style for fat visualization.

```typescript
type FatDisplayMode = 'volume' | 'surface';
```

### HeartChamberStructure

Individual heart chamber from TotalSegmentator.

```typescript
interface HeartChamberStructure {
  id: HeartChamberId;
  name: string;
  loaded: boolean;
  visible: boolean;
  color: [number, number, number];  // RGB 0-1
  mesh?: MeshData;                  // Reuses existing MeshData type
  vtkImageData?: unknown;           // Binary mask
}

type HeartChamberId = 
  | 'myocardium'
  | 'atrium_left'
  | 'ventricle_left'
  | 'atrium_right'
  | 'ventricle_right'
  | 'aorta'
  | 'pulmonary_artery';

const HEART_CHAMBER_DEFINITIONS: Record<HeartChamberId, { name: string; color: [number, number, number] }> = {
  myocardium: { name: 'Myocardium', color: [0.8, 0.2, 0.2] },
  atrium_left: { name: 'Left Atrium', color: [0.9, 0.4, 0.4] },
  ventricle_left: { name: 'Left Ventricle', color: [0.7, 0.1, 0.1] },
  atrium_right: { name: 'Right Atrium', color: [0.4, 0.4, 0.9] },
  ventricle_right: { name: 'Right Ventricle', color: [0.2, 0.2, 0.8] },
  aorta: { name: 'Aorta', color: [1.0, 0.3, 0.3] },
  pulmonary_artery: { name: 'Pulmonary Artery', color: [0.5, 0.5, 0.9] }
};
```

### GPUAdaptiveState

State for adaptive rendering quality.

```typescript
interface GPUAdaptiveState {
  detectedCapability: 'high' | 'medium' | 'low';
  currentQuality: 'high' | 'medium' | 'low';
  frameRate: number;
  isReducedQuality: boolean;
  reductionReason?: string;
}
```

## Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                        ViewerStore                               │
├─────────────────────────────────────────────────────────────────┤
│ primaryVolume: VolumeMetadata                                   │
│ volumeData: vtkImageData (CT scan)                              │
│ activeTab: TabId                                                │
│ viewStates: Record<TabId, TabViewState>                         │
│ segmentation: SegmentationState                                 │
│ cardiacFat: CardiacFatState   ←── NEW                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     CardiacFatState                              │
├─────────────────────────────────────────────────────────────────┤
│ huThreshold ────────────► HUThresholdRange                      │
│ heartRegionConstraint ──► HeartRegionConstraint                 │
│ heartStructures ────────► Map<HeartChamberId, HeartChamberStructure>│
│ constraintMask ─────────► vtkImageData (union + dilated)        │
│ fatVolume ──────────────► vtkImageData (masked CT for fat)      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   CardiacFatManager                              │
├─────────────────────────────────────────────────────────────────┤
│ Subscribes to store changes                                     │
│ Manages VTK rendering pipeline:                                 │
│   - fatVolumeActor (vtkVolume)                                  │
│   - heartMeshActors (vtkActor[])                                │
│   - boundaryActor (vtkActor, wireframe)                         │
│   - excludedFatActor (vtkVolume, gray)                          │
└─────────────────────────────────────────────────────────────────┘
```

## State Transitions

### Loading Heart Structures

```
Initial ──► Loading ──► Loaded (with warnings if partial)
            │
            └──► Error (file parsing failed)
```

### Computing Constraint Mask

```
Structures Loaded ──► Computing (Web Worker) ──► Mask Ready
                          │
                          └──► marginMm changed ──► Recompute
```

### Fat Display Update Triggers

| Trigger | Action |
|---------|--------|
| HU threshold change | Update volume transfer function (fast) |
| Margin change | Recompute dilation mask (slow, Web Worker) |
| Constraint toggle | Switch between full/masked volume |
| Display mode change | Switch volume actor ↔ surface actor |
| Opacity change | Update volume property (fast) |

## Validation Rules

1. **HU Threshold**: `lower < upper`, both within [-1024, 3071]
2. **Margin**: 1mm ≤ marginMm ≤ 50mm
3. **Opacity**: 0.0 ≤ fatOpacity ≤ 1.0
4. **Heart constraint requires**: At least one heart structure loaded
